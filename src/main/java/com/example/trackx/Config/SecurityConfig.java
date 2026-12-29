package com.example.trackx.Config;

import com.example.trackx.Security.JwtAuthenticationFilter;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter
    ) {
        this.jwtAuthenticationFilter =
                jwtAuthenticationFilter;
    }

    // ==========================================
    // SECURITY FILTER CHAIN
    // ==========================================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http

                // ======================================
                // DISABLE DEFAULT AUTHENTICATION
                // ======================================

                .csrf(csrf -> csrf.disable())

                .formLogin(form -> form.disable())

                .httpBasic(basic -> basic.disable())

                // ======================================
                // CORS CONFIGURATION
                // ======================================

                .cors(cors -> cors.configurationSource(
                        corsConfigurationSource()
                ))

                // ======================================
                // STATELESS JWT AUTHENTICATION
                // ======================================

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                // ======================================
                // ROLE-BASED AUTHORIZATION
                // ======================================

                .authorizeHttpRequests(auth -> auth

                        // CORS preflight requests

                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        // ==================================
                        // PUBLIC AUTHENTICATION ENDPOINTS
                        // ==================================

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/register",
                                "/api/auth/login"
                        ).permitAll()

                        // ==================================
                        // FORGOT PASSWORD AND OTP
                        // ==================================

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/forgot-password",
                                "/api/auth/verify-otp",
                                "/api/auth/reset-password"
                        ).permitAll()

                        // ==================================
                        // WEBSOCKET HANDSHAKE
                        // ==================================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/ws"
                        ).permitAll()

                        // Error endpoint

                        .requestMatchers(
                                "/error"
                        ).permitAll()

                        // ==================================
                        // REPORTS AND ANALYTICS
                        // ADMIN ONLY
                        // ==================================

                        .requestMatchers(
                                "/api/reports",
                                "/api/reports/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // ADMIN ENDPOINTS
                        // ==================================

                        .requestMatchers(
                                "/api/admin/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // DELIVERY AGENT ENDPOINTS
                        // ==================================

                        .requestMatchers(
                                "/api/agent/**"
                        ).hasRole("DELIVERY_AGENT")

                        // ==================================
                        // SHARED TRACKING INFORMATION
                        // ==================================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/shipments/*/tracking"
                        ).hasAnyRole(
                                "ADMIN",
                                "USER",
                                "DELIVERY_AGENT"
                        )

                        // ==================================
                        // SHIPMENT BOOKING
                        // ==================================

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/shipments/book"
                        ).hasAnyRole(
                                "ADMIN",
                                "USER"
                        )

                        // ==================================
                        // ADMIN: CREATE SHIPMENTS
                        // ==================================

                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/shipments",
                                "/api/shipments/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // ADMIN: UPDATE SHIPMENTS
                        // ==================================

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/shipments/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // ADMIN: PARTIAL UPDATES
                        // ==================================

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/shipments/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // ADMIN: DELETE SHIPMENTS
                        // ==================================

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/shipments/**"
                        ).hasRole("ADMIN")

                        // ==================================
                        // ADMIN AND USER: VIEW SHIPMENTS
                        // ==================================

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/shipments",
                                "/api/shipments/**"
                        ).hasAnyRole(
                                "ADMIN",
                                "USER"
                        )

                        // ==================================
                        // DENY UNKNOWN ENDPOINTS
                        // ==================================

                        .anyRequest().denyAll()
                )

                // ======================================
                // AUTHENTICATION ERROR HANDLING
                // ======================================

                .exceptionHandling(exception -> exception

                        .authenticationEntryPoint(
                                (request, response, authException) -> {

                                    response.setStatus(
                                            HttpServletResponse.SC_UNAUTHORIZED
                                    );

                                    response.setContentType(
                                            "application/json"
                                    );

                                    response.setCharacterEncoding(
                                            "UTF-8"
                                    );

                                    response.getWriter().write(
                                            """
                                            {
                                                 "status": 401,
                                                 "error": "Unauthorized",
                                                 "message": "Authentication is required."
                                            }
                                            """
                                    );
                                }
                        )

                        .accessDeniedHandler(
                                (request, response, accessDeniedException) -> {

                                    response.setStatus(
                                            HttpServletResponse.SC_FORBIDDEN
                                    );

                                    response.setContentType(
                                            "application/json"
                                    );

                                    response.setCharacterEncoding(
                                            "UTF-8"
                                    );

                                    response.getWriter().write(
                                            """
                                            {
                                                 "status": 403,
                                                 "error": "Forbidden",
                                                 "message": "You do not have permission to perform this operation."
                                            }
                                            """
                                    );
                                }
                        )
                )

                // ======================================
                // JWT AUTHENTICATION FILTER
                // ======================================

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    // ==========================================
    // CORS CONFIGURATION
    // ==========================================

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration =
                new CorsConfiguration();

        configuration.setAllowedOrigins(
                List.of(
                        "http://localhost:5174",
                        "http://127.0.0.1:5174",
                        "http://192.168.0.103:5174",
                        "https://unwatched-blinking-cauterize.ngrok-free.dev"
                )
        );

        configuration.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS"
                )
        );

        configuration.setAllowedHeaders(
                List.of(
                        "Authorization",
                        "Content-Type",
                        "Accept"
                )
        );

        configuration.setAllowCredentials(true);

        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                configuration
        );

        return source;
    }

    // ==========================================
    // PREVENT DUPLICATE JWT FILTER REGISTRATION
    // ==========================================

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter>
    jwtFilterRegistration() {

        FilterRegistrationBean<JwtAuthenticationFilter>
                registration =
                new FilterRegistrationBean<>(
                        jwtAuthenticationFilter
                );

        registration.setEnabled(false);

        return registration;
    }
}