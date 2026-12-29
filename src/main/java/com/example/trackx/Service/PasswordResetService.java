package com.example.trackx.Service;

import com.example.trackx.DTO.ForgotPasswordDto;
import com.example.trackx.DTO.VerifyOtpDto;
import com.example.trackx.DTO.ResetPasswordDto;

import com.example.trackx.Entity.User;
import com.example.trackx.Entity.PasswordResetOtp;

import com.example.trackx.Repository.UserRepo;
import com.example.trackx.Repository.PasswordResetOtpRepo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;

@Service
public class PasswordResetService {

    private final UserRepo userRepo;

    private final PasswordResetOtpRepo otpRepo;

    private final PasswordEncoder passwordEncoder;

    private final EmailService emailService;

    private final SecureRandom secureRandom =
            new SecureRandom();

    @Value("${app.password-reset.otp-expiration-minutes:5}")
    private int otpExpirationMinutes;

    @Value("${app.password-reset.resend-delay-seconds:60}")
    private int resendDelaySeconds;

    @Value("${app.password-reset.max-attempts:5}")
    private int maxAttempts;

    @Value("${app.password-reset.otp-secret}")
    private String otpSecret;

    private static final String REQUEST_MESSAGE =
            "If the email is registered, an OTP will be sent.";

    public PasswordResetService(
            UserRepo userRepo,
            PasswordResetOtpRepo otpRepo,
            PasswordEncoder passwordEncoder,
            EmailService emailService
    ) {

        this.userRepo = userRepo;
        this.otpRepo = otpRepo;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    // ==========================================
    // FORGOT PASSWORD - GENERATE OTP
    // ==========================================

    @Transactional
    public String forgotPassword(ForgotPasswordDto dto) {

        String email = normalizeEmail(dto.getEmail());

        User user = userRepo.findByEmailForUpdate(email)
                .orElse(null);

        if (user == null) {

            return REQUEST_MESSAGE;
        }

        LocalDateTime now = LocalDateTime.now();

        PasswordResetOtp resetOtp =
                otpRepo.findByEmailIgnoreCase(email)
                        .orElse(null);

        if (resetOtp != null &&
                resetOtp.getCreatedAt() != null &&
                now.isBefore(
                        resetOtp.getCreatedAt()
                                .plusSeconds(resendDelaySeconds)
                )) {

            return REQUEST_MESSAGE;
        }

        if (resetOtp == null) {

            resetOtp = new PasswordResetOtp();
        }

        String otp = generateOtp();

        resetOtp.setEmail(email);

        resetOtp.setOtpHash(hashOtp(email, otp));

        resetOtp.setCreatedAt(now);

        resetOtp.setExpiresAt(
                now.plusMinutes(otpExpirationMinutes)
        );

        resetOtp.setAttempts(0);

        resetOtp.setVerified(false);

        resetOtp.setUsed(false);

        resetOtp.setResetTokenHash(null);

        resetOtp.setResetTokenExpiresAt(null);

        otpRepo.save(resetOtp);

        afterCommit(() ->
                emailService.sendPasswordResetOtp(
                        email,
                        otp
                )
        );

        return REQUEST_MESSAGE;
    }

    // ==========================================
    // VERIFY OTP
    // ==========================================

    @Transactional(
            noRollbackFor = ResponseStatusException.class
    )
    public String verifyOtp(VerifyOtpDto dto) {

        String email = normalizeEmail(dto.getEmail());

        userRepo.findByEmailForUpdate(email)
                .orElseThrow(this::invalidOtp);

        PasswordResetOtp resetOtp =
                otpRepo.findByEmailIgnoreCase(email)
                        .orElseThrow(this::invalidOtp);

        if (resetOtp.isExpired() ||
                resetOtp.isUsed() ||
                resetOtp.isVerified() ||
                resetOtp.getAttempts() >= maxAttempts) {

            throw invalidOtp();
        }

        String submittedHash =
                hashOtp(email, dto.getOtp());

        if (!secureEquals(
                submittedHash,
                resetOtp.getOtpHash()
        )) {

            resetOtp.setAttempts(
                    resetOtp.getAttempts() + 1
            );

            otpRepo.save(resetOtp);

            throw invalidOtp();
        }

        String resetToken = generateResetToken();

        resetOtp.setVerified(true);

        resetOtp.setResetTokenHash(
                hashToken(resetToken)
        );

        resetOtp.setResetTokenExpiresAt(
                LocalDateTime.now().plusMinutes(10)
        );

        otpRepo.save(resetOtp);

        return resetToken;
    }

    // ==========================================
    // RESET PASSWORD
    // ==========================================

    @Transactional
    public String resetPassword(ResetPasswordDto dto) {

        String newPassword = dto.getNewPassword();

        String confirmPassword =
                dto.getConfirmPassword();

        if (!newPassword.equals(confirmPassword)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Passwords do not match"
            );
        }

        if (newPassword.length() < 8 ||
                newPassword.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters "
                            + "and must not exceed 72 bytes"
            );
        }

        String tokenHash =
                hashToken(dto.getResetToken());

        // Find email before acquiring database locks

        String email = otpRepo
                .findByResetTokenHash(tokenHash)
                .map(PasswordResetOtp::getEmail)
                .orElseThrow(this::invalidResetToken);

        // Always lock user before OTP record

        User user = userRepo
                .findByEmailForUpdate(email)
                .orElseThrow(this::invalidResetToken);

        PasswordResetOtp resetOtp = otpRepo
                .findByResetTokenHashAndVerifiedTrueAndUsedFalse(
                        tokenHash
                )
                .orElseThrow(this::invalidResetToken);

        if (resetOtp.isResetTokenExpired() ||
                !email.equals(resetOtp.getEmail())) {

            throw invalidResetToken();
        }

        if (passwordEncoder.matches(
                newPassword,
                user.getPassword()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different "
                            + "from your current password"
            );
        }

        // Encrypt and update password

        user.setPassword(
                passwordEncoder.encode(newPassword)
        );

        // Invalidate previously generated JWT tokens

        user.incrementTokenVersion();

        userRepo.save(user);

        // Prevent reset token reuse

        resetOtp.setUsed(true);

        resetOtp.setResetTokenHash(null);

        resetOtp.setResetTokenExpiresAt(null);

        otpRepo.save(resetOtp);

        afterCommit(() ->
                emailService.sendPasswordResetSuccess(
                        user.getEmail()
                )
        );

        return "Password reset successfully. "
                + "Please login with your new password.";
    }

    // ==========================================
    // GENERATE SECURE SIX-DIGIT OTP
    // ==========================================

    private String generateOtp() {

        return String.format(
                Locale.ROOT,
                "%06d",
                secureRandom.nextInt(1000000)
        );
    }

    // ==========================================
    // GENERATE SECURE RESET TOKEN
    // ==========================================

    private String generateResetToken() {

        byte[] tokenBytes = new byte[32];

        secureRandom.nextBytes(tokenBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(tokenBytes);
    }

    // ==========================================
    // HASH OTP USING HMAC SHA-256
    // ==========================================

    private String hashOtp(String email, String otp) {

        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            SecretKeySpec key = new SecretKeySpec(
                    Base64.getDecoder().decode(otpSecret),
                    "HmacSHA256"
            );

            mac.init(key);

            byte[] hash = mac.doFinal(
                    (email + ":" + otp)
                            .getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder()
                    .encodeToString(hash);

        } catch (Exception ex) {

            throw new IllegalStateException(
                    "Unable to secure OTP",
                    ex
            );
        }
    }

    // ==========================================
    // HASH RESET TOKEN
    // ==========================================

    private String hashToken(String token) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder()
                    .encodeToString(hash);

        } catch (Exception ex) {

            throw new IllegalStateException(
                    "Unable to secure reset token",
                    ex
            );
        }
    }

    // ==========================================
    // SECURE HASH COMPARISON
    // ==========================================

    private boolean secureEquals(
            String first,
            String second
    ) {

        if (first == null || second == null) {

            return false;
        }

        return MessageDigest.isEqual(
                first.getBytes(StandardCharsets.UTF_8),
                second.getBytes(StandardCharsets.UTF_8)
        );
    }

    // ==========================================
    // NORMALIZE EMAIL
    // ==========================================

    private String normalizeEmail(String email) {

        return email.trim()
                .toLowerCase(Locale.ROOT);
    }

    // ==========================================
    // SEND EMAIL AFTER DATABASE COMMIT
    // ==========================================

    private void afterCommit(Runnable action) {

        TransactionSynchronizationManager
                .registerSynchronization(
                        new TransactionSynchronization() {

                            @Override
                            public void afterCommit() {

                                try {

                                    action.run();

                                } catch (Exception ex) {

                                    System.err.println(
                                            "TrackX password recovery "
                                                    + "email delivery failed."
                                    );
                                }
                            }
                        }
                );
    }

    // ==========================================
    // ERROR HANDLING
    // ==========================================

    private ResponseStatusException invalidOtp() {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid or expired OTP"
        );
    }

    private ResponseStatusException invalidResetToken() {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid or expired reset token"
        );
    }
}