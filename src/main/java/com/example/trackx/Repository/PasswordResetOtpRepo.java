package com.example.trackx.Repository;

import com.example.trackx.Entity.PasswordResetOtp;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface PasswordResetOtpRepo
        extends JpaRepository<PasswordResetOtp, Long> {

    // ==========================================
    // FIND OTP BY EMAIL
    // ==========================================

    Optional<PasswordResetOtp> findByEmail(
            String email
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PasswordResetOtp> findByEmailIgnoreCase(
            String email
    );

    // ==========================================
    // FIND RESET TOKEN
    // ==========================================

    Optional<PasswordResetOtp> findByResetTokenHash(
            String resetTokenHash
    );

    // ==========================================
    // FIND VERIFIED AND UNUSED RESET TOKEN
    // ==========================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PasswordResetOtp>
    findByResetTokenHashAndVerifiedTrueAndUsedFalse(
            String resetTokenHash
    );

    // ==========================================
    // CHECK EMAIL
    // ==========================================

    boolean existsByEmailIgnoreCase(
            String email
    );

    // ==========================================
    // DELETE OTP BY EMAIL
    // ==========================================

    void deleteByEmailIgnoreCase(
            String email
    );

    // ==========================================
    // DELETE EXPIRED OTP RECORDS
    // ==========================================

    long deleteByExpiresAtBeforeAndResetTokenHashIsNull(
            LocalDateTime expiryTime
    );

    // ==========================================
    // DELETE EXPIRED RESET TOKENS
    // ==========================================

    long deleteByResetTokenExpiresAtBefore(
            LocalDateTime expiryTime
    );
}