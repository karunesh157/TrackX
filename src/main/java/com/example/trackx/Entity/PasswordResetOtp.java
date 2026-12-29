package com.example.trackx.Entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "password_reset_otps",
        indexes = {
                @Index(
                        name = "idx_password_reset_email",
                        columnList = "email"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class PasswordResetOtp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Registered user email

    @Column(nullable = false, unique = true)
    private String email;

    // Store hashed OTP instead of plain OTP

    @Column(nullable = false)
    private String otpHash;

    // OTP creation time

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // OTP expiration time

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    // Failed verification attempts

    @Column(nullable = false)
    private int attempts = 0;

    // OTP verification status

    @Column(nullable = false)
    private boolean verified = false;

    // Whether password reset has been completed

    @Column(nullable = false)
    private boolean used = false;

    // Hashed single-use password reset token

    @Column(unique = true)
    private String resetTokenHash;

    // Reset token expiration time

    private LocalDateTime resetTokenExpiresAt;

    // ==========================================
    // AUTOMATIC CREATION TIMESTAMP
    // ==========================================

    @PrePersist
    public void beforeInsert() {

        if (createdAt == null) {

            createdAt = LocalDateTime.now();
        }
    }

    // ==========================================
    // CHECK OTP EXPIRATION
    // ==========================================

    public boolean isExpired() {

        return expiresAt == null ||
                !LocalDateTime.now().isBefore(expiresAt);
    }

    // ==========================================
    // CHECK RESET TOKEN EXPIRATION
    // ==========================================

    public boolean isResetTokenExpired() {

        return resetTokenExpiresAt == null ||
                !LocalDateTime.now()
                        .isBefore(resetTokenExpiresAt);
    }
}