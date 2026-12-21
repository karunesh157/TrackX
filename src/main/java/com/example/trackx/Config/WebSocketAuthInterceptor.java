package com.example.trackx.Config;

import com.example.trackx.Entity.User;
import com.example.trackx.Repository.UserRepo;
import com.example.trackx.Service.JwtService;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class WebSocketAuthInterceptor
        implements ChannelInterceptor {

    private final JwtService jwtService;

    private final UserRepo userRepo;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            UserRepo userRepo
    ) {

        this.jwtService = jwtService;
        this.userRepo = userRepo;
    }

    // ==========================================
    // INTERCEPT WEBSOCKET MESSAGES
    // ==========================================

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null) {

            throw new AccessDeniedException(
                    "Invalid WebSocket message"
            );
        }

        StompCommand command =
                accessor.getCommand();

        // ======================================
        // AUTHENTICATE CONNECTION
        // ======================================

        if (StompCommand.CONNECT.equals(command)
                || StompCommand.STOMP.equals(command)) {

            authenticateConnection(accessor);

            return message;
        }

        // ======================================
        // ALLOW DISCONNECTION
        // ======================================

        if (StompCommand.DISCONNECT.equals(command)) {

            return message;
        }

        // ======================================
        // VERIFY AUTHENTICATED USER
        // ======================================

        if (!(accessor.getUser()
                instanceof UsernamePasswordAuthenticationToken authentication)
                || !authentication.isAuthenticated()) {

            throw new AccessDeniedException(
                    "WebSocket authentication required"
            );
        }

        // ======================================
        // VALIDATE SUBSCRIPTION
        // ======================================

        if (StompCommand.SUBSCRIBE.equals(command)) {

            String destination =
                    accessor.getDestination();

            if (!"/user/queue/shipments"
                    .equals(destination)) {

                throw new AccessDeniedException(
                        "Subscription not permitted"
                );
            }

            return message;
        }

        // ======================================
        // ALLOW UNSUBSCRIBE AND HEARTBEATS
        // ======================================

        if (StompCommand.UNSUBSCRIBE.equals(command)
                || command == null) {

            return message;
        }

        // ======================================
        // BLOCK CLIENT MESSAGE PUBLISHING
        // ======================================

        throw new AccessDeniedException(
                "WebSocket command not permitted"
        );
    }

    // ==========================================
    // JWT AUTHENTICATION
    // ==========================================

    private void authenticateConnection(
            StompHeaderAccessor accessor
    ) {

        String authorization =
                accessor.getFirstNativeHeader(
                        "Authorization"
                );

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw new AccessDeniedException(
                    "JWT token is required"
            );
        }

        String token =
                authorization.substring(7).trim();

        try {

            // Extract email from JWT token

            String email =
                    jwtService.extractEmail(token);

            if (email == null || email.isBlank()) {

                throw new AccessDeniedException(
                        "Invalid JWT token"
                );
            }

            // Find user from PostgreSQL database

            User user = userRepo.findByEmail(email)
                    .orElseThrow(() ->
                            new AccessDeniedException(
                                    "User not found"
                            )
                    );

            // Validate JWT using complete User object

            if (!jwtService.isTokenValid(
                    token,
                    user
            )) {

                throw new AccessDeniedException(
                        "Invalid or expired JWT token"
                );
            }

            // Assign ADMIN or USER authority

            List<SimpleGrantedAuthority> authorities =
                    List.of(
                            new SimpleGrantedAuthority(
                                    "ROLE_" + user.getRole().name()
                            )
                    );

            // Create authenticated WebSocket user

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            user.getEmail(),
                            null,
                            authorities
                    );

            // Attach authenticated user to WebSocket

            accessor.setUser(authentication);

        } catch (RuntimeException exception) {

            throw new AccessDeniedException(
                    "WebSocket authentication failed",
                    exception
            );
        }
    }
}