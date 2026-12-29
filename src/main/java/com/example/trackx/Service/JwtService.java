package com.example.trackx.Service;

import com.example.trackx.Entity.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.util.Date;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration}")
    private long expiration;

    // ==========================================
    // GENERATE JWT TOKEN
    // ==========================================

    public String generateToken(User user) {

        return Jwts.builder()

                .subject(user.getEmail())

                .claim(
                        "role",
                        user.getRole().name()
                )

                .claim(
                        "tokenVersion",
                        user.getTokenVersion()
                )

                .issuedAt(new Date())

                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                        + expiration
                        )
                )

                .signWith(getSigningKey())

                .compact();
    }

    // ==========================================
    // EXTRACT EMAIL
    // ==========================================

    public String extractEmail(String token) {

        return extractAllClaims(token)
                .getSubject();
    }

    // ==========================================
    // EXTRACT ROLE
    // ==========================================

    public String extractRole(String token) {

        return extractAllClaims(token)
                .get("role", String.class);
    }

    // ==========================================
    // EXTRACT TOKEN VERSION
    // ==========================================

    public Long extractTokenVersion(String token) {

        Long version = extractAllClaims(token)
                .get("tokenVersion", Long.class);

        return version == null ? 0L : version;
    }

    // ==========================================
    // EXTRACT EXPIRATION DATE
    // ==========================================

    public Date extractExpiration(String token) {

        return extractAllClaims(token)
                .getExpiration();
    }

    // ==========================================
    // CHECK TOKEN EXPIRATION
    // ==========================================

    public boolean isTokenExpired(String token) {

        try {

            Date expiry = extractExpiration(token);

            return expiry == null ||
                    !expiry.after(new Date());

        } catch (
                JwtException |
                IllegalArgumentException ex
        ) {

            return true;
        }
    }

    // ==========================================
    // VALIDATE JWT TOKEN
    // ==========================================

    public boolean isTokenValid(
            String token,
            User user
    ) {

        try {

            Claims claims = extractAllClaims(token);

            String email = claims.getSubject();

            Date expiry = claims.getExpiration();

            Long tokenVersion = claims.get(
                    "tokenVersion",
                    Long.class
            );

            // Support previously generated tokens

            if (tokenVersion == null) {

                tokenVersion = 0L;
            }

            return user.getEmail().equals(email)

                    && expiry != null

                    && expiry.after(new Date())

                    && user.getTokenVersion()
                    .equals(tokenVersion);

        } catch (
                JwtException |
                IllegalArgumentException ex
        ) {

            return false;
        }
    }

    // ==========================================
    // EXTRACT ALL CLAIMS
    // ==========================================

    private Claims extractAllClaims(String token) {

        return Jwts.parser()

                .verifyWith(getSigningKey())

                .build()

                .parseSignedClaims(token)

                .getPayload();
    }

    // ==========================================
    // GENERATE SIGNING KEY
    // ==========================================

    private SecretKey getSigningKey() {

        byte[] keyBytes =
                Decoders.BASE64.decode(secretKey);

        return Keys.hmacShaKeyFor(keyBytes);
    }
}