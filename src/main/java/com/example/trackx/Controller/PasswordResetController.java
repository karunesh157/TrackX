package com.example.trackx.Controller;

import com.example.trackx.DTO.ForgotPasswordDto;
import com.example.trackx.DTO.VerifyOtpDto;
import com.example.trackx.DTO.ResetPasswordDto;

import com.example.trackx.Service.PasswordResetService;

import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    public PasswordResetController(
            PasswordResetService passwordResetService
    ) {
        this.passwordResetService = passwordResetService;
    }

    // ==========================================
    // FORGOT PASSWORD - SEND OTP
    // ==========================================

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordDto dto
    ) {

        String message =
                passwordResetService.forgotPassword(dto);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "message", message
                ));
    }

    // ==========================================
    // VERIFY OTP
    // ==========================================

    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(
            @Valid @RequestBody VerifyOtpDto dto
    ) {

        String resetToken =
                passwordResetService.verifyOtp(dto);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "message", "OTP verified successfully",
                        "resetToken", resetToken
                ));
    }

    // ==========================================
    // RESET PASSWORD
    // ==========================================

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordDto dto
    ) {

        String message =
                passwordResetService.resetPassword(dto);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "message", message
                ));
    }
}