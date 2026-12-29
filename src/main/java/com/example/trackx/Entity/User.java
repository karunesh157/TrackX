package com.example.trackx.Entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    // JWT token version for session invalidation

    @JsonIgnore
    @Column(name = "token_version")
    private Long tokenVersion = 0L;

    // ==========================================
    // CONSTRUCTORS
    // ==========================================

    public User() {
    }

    public User(
            String name,
            String email,
            String password,
            Role role
    ) {

        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    // ==========================================
    // GETTERS AND SETTERS
    // ==========================================

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    // ==========================================
    // TOKEN VERSION
    // ==========================================

    public Long getTokenVersion() {

        return tokenVersion == null
                ? 0L
                : tokenVersion;
    }

    public void setTokenVersion(Long tokenVersion) {

        this.tokenVersion =
                tokenVersion == null
                        ? 0L
                        : tokenVersion;
    }

    // Invalidate previously issued JWT tokens

    public void incrementTokenVersion() {

        this.tokenVersion =
                getTokenVersion() + 1;
    }

    // ==========================================
    // ENTITY LIFECYCLE
    // ==========================================

    @PrePersist
    @PreUpdate
    public void initializeTokenVersion() {

        if (tokenVersion == null) {

            tokenVersion = 0L;
        }
    }
}