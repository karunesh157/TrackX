package com.example.trackx.Service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String senderEmail;

    @Value("${app.password-reset.otp-expiration-minutes:5}")
    private int otpExpirationMinutes;

    public EmailService(JavaMailSender mailSender) {

        this.mailSender = mailSender;
    }

    // ==========================================
    // SEND PASSWORD RESET OTP
    // ==========================================

    public void sendPasswordResetOtp(
            String email,
            String otp
    ) {

        SimpleMailMessage message =
                new SimpleMailMessage();

        message.setFrom(senderEmail);

        message.setTo(email);

        message.setSubject(
                "TrackX - Password Reset Verification"
        );

        message.setText(
                "Dear TrackX User,\n\n" +

                        "We received a request to reset your " +
                        "TrackX account password.\n\n" +

                        "Your verification OTP is: " +
                        otp + "\n\n" +

                        "This OTP is valid for " +
                        otpExpirationMinutes +
                        " minutes.\n\n" +

                        "For your security, please do not " +
                        "share this OTP with anyone.\n\n" +

                        "If you did not request a password " +
                        "reset, please ignore this email.\n\n" +

                        "Regards,\n" +
                        "TrackX Team\n" +
                        "Logistics & Shipment Management System"
        );

        mailSender.send(message);
    }

    // ==========================================
    // PASSWORD RESET SUCCESS NOTIFICATION
    // ==========================================

    public void sendPasswordResetSuccess(
            String email
    ) {

        SimpleMailMessage message =
                new SimpleMailMessage();

        message.setFrom(senderEmail);

        message.setTo(email);

        message.setSubject(
                "TrackX - Password Reset Successful"
        );

        message.setText(
                "Dear TrackX User,\n\n" +

                        "Your TrackX account password has " +
                        "been successfully reset.\n\n" +

                        "You can now log in using your " +
                        "new password.\n\n" +

                        "If you did not make this change, " +
                        "please contact the administrator " +
                        "immediately.\n\n" +

                        "Regards,\n" +
                        "TrackX Team\n" +
                        "Logistics & Shipment Management System"
        );

        mailSender.send(message);
    }
}