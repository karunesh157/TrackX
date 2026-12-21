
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

    // Generate JWT Token

    public String generateToken(User user) {

        return Jwts.builder()

                .subject(user.getEmail())

                .claim("role", user.getRole().name())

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

    // Extract Email

    public String extractEmail(String token) {

        return extractAllClaims(token).getSubject();
    }

    // Extract Role

    public String extractRole(String token) {

        return extractAllClaims(token)
                .get("role", String.class);
    }

    // Extract Expiration Date

    public Date extractExpiration(String token) {

        return extractAllClaims(token)
                .getExpiration();
    }

    // Check Token Expiration

    public boolean isTokenExpired(String token) {

        try {

            return extractExpiration(token)
                    .before(new Date());

        } catch (JwtException | IllegalArgumentException ex) {

            return true;
        }
    }

    // Validate JWT Token

    public boolean isTokenValid(String token, User user) {

        try {

            Claims claims = extractAllClaims(token);

            String email = claims.getSubject();

            return user.getEmail().equals(email)

                    && claims.getExpiration().after(new Date());

        } catch (JwtException | IllegalArgumentException ex) {

            return false;
        }
    }

    // Extract All Claims

    private Claims extractAllClaims(String token) {

        return Jwts.parser()

                .verifyWith(getSigningKey())

                .build()

                .parseSignedClaims(token)

                .getPayload();
    }

    // Generate Signing Key

    private SecretKey getSigningKey() {

        byte[] keyBytes =
                Decoders.BASE64.decode(secretKey);

        return Keys.hmacShaKeyFor(keyBytes);
    }
}
