package com.example.trackx.Service;


import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GeocodingService {

    private final RestClient restClient;

    private final Map<String, Coordinates> cache =
            new ConcurrentHashMap<>();

    private long lastRequestTime = 0;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public GeocodingService() {

        this.restClient = RestClient.builder()

                .baseUrl(
                        "https://nominatim.openstreetmap.org"
                )

                .defaultHeader(
                        "User-Agent",
                        "TrackX-Student-Logistics-Project/1.0"
                )

                .defaultHeader(
                        "Accept",
                        "application/json"
                )

                .build();
    }

    // ==========================================
    // CONVERT LOCATION INTO COORDINATES
    // ==========================================

    public synchronized Coordinates getCoordinates(
            String location
    ) {

        if (location == null || location.isBlank()) {

            throw new IllegalArgumentException(
                    "Location is required"
            );
        }

        String normalizedLocation = location.trim();

        String cacheKey =
                normalizedLocation.toLowerCase(
                        java.util.Locale.ROOT
                );

        // Return previously searched location

        if (cache.containsKey(cacheKey)) {

            return cache.get(cacheKey);
        }

        // Respect public API rate limit

        waitForRateLimit();

        List<?> results;

        try {

            results = restClient.get()

                    .uri(uriBuilder -> uriBuilder

                            .path("/search")

                            .queryParam(
                                    "q",
                                    normalizedLocation
                            )

                            .queryParam(
                                    "format",
                                    "json"
                            )

                            .queryParam(
                                    "limit",
                                    1
                            )

                            .queryParam(
                                    "countrycodes",
                                    "in"
                            )

                            .build()
                    )

                    .retrieve()

                    .body(List.class);

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Location service is currently unavailable",
                    exception
            );

        } finally {

            lastRequestTime =
                    System.currentTimeMillis();
        }

        // Check whether location exists

        if (results == null || results.isEmpty()) {

            throw new IllegalArgumentException(
                    "Location not found: " + normalizedLocation
            );
        }

        if (!(results.get(0) instanceof Map<?, ?> result)) {

            throw new IllegalStateException(
                    "Invalid location service response"
            );
        }

        // Extract latitude and longitude

        double latitude = Double.parseDouble(
                String.valueOf(result.get("lat"))
        );

        double longitude = Double.parseDouble(
                String.valueOf(result.get("lon"))
        );

        String displayName = String.valueOf(
                result.get("display_name")
        );

        Coordinates coordinates = new Coordinates(
                latitude,
                longitude,
                displayName
        );

        // Store result in cache

        cache.put(cacheKey, coordinates);

        return coordinates;
    }

    // ==========================================
    // API RATE LIMIT
    // ==========================================

    private void waitForRateLimit() {

        long elapsed =
                System.currentTimeMillis()
                        - lastRequestTime;

        long remaining = 1100 - elapsed;

        if (remaining > 0) {

            try {

                Thread.sleep(remaining);

            } catch (InterruptedException exception) {

                Thread.currentThread().interrupt();

                throw new IllegalStateException(
                        "Location request interrupted",
                        exception
                );
            }
        }
    }

    // ==========================================
    // COORDINATES RESPONSE
    // ==========================================

    public record Coordinates(

            double latitude,

            double longitude,

            String displayName

    ) {
    }
}