package com.example.trackx.Config;

import org.springframework.context.annotation.Configuration;

import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;

import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    private final WebSocketAuthInterceptor
            webSocketAuthInterceptor;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public WebSocketConfig(
            WebSocketAuthInterceptor webSocketAuthInterceptor
    ) {
        this.webSocketAuthInterceptor =
                webSocketAuthInterceptor;
    }

    // ==========================================
    // MESSAGE BROKER CONFIGURATION
    // ==========================================

    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry
    ) {

        // Server-to-client messages

        registry.enableSimpleBroker(
                "/topic",
                "/queue"
        );

        // Client-to-server messages

        registry.setApplicationDestinationPrefixes(
                "/app"
        );

        // Private user-specific messages

        registry.setUserDestinationPrefix(
                "/user"
        );

        // Preserve message publishing order

        registry.setPreservePublishOrder(true);
    }

    // ==========================================
    // WEBSOCKET CONNECTION ENDPOINT
    // ==========================================

    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry
    ) {

        registry.addEndpoint("/ws")
                .setAllowedOrigins(
                        "http://localhost:5174",
                        "http://127.0.0.1:5174",
                        "http://192.168.0.103:5174",
                        "https://unwatched-blinking-cauterize.ngrok-free.dev"
                );
    }

    // ==========================================
    // WEBSOCKET JWT AUTHENTICATION
    // ==========================================

    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration
    ) {

        registration.interceptors(
                webSocketAuthInterceptor
        );
    }
}