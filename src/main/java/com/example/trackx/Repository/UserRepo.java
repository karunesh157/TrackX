package com.example.trackx.Repository;

import com.example.trackx.Entity.User;
import com.example.trackx.Entity.Role;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepo extends JpaRepository<User, Long> {

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // ==========================================
    // PASSWORD RESET
    // ==========================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT u FROM User u
            WHERE u.email = :email
            """)
    Optional<User> findByEmailForUpdate(
            @Param("email") String email
    );

    // ==========================================
    // ROLE-BASED USER RETRIEVAL
    // ==========================================

    List<User> findByRole(Role role);

    List<User> findByRoleOrderByNameAsc(Role role);

    Optional<User> findByIdAndRole(
            Long id,
            Role role
    );

    Optional<User> findByEmailAndRole(
            String email,
            Role role
    );

    // ==========================================
    // USER STATISTICS
    // ==========================================

    long countByRole(Role role);

    // ==========================================
    // ROLE VALIDATION
    // ==========================================

    boolean existsByIdAndRole(
            Long id,
            Role role
    );
}