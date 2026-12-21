package com.example.trackx.DTO;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class LiveLocationDto {

    // ==========================================
    // GPS COORDINATES
    // ==========================================

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90.0", message = "Invalid latitude")
    @DecimalMax(value = "90.0", message = "Invalid latitude")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180.0", message = "Invalid longitude")
    @DecimalMax(value = "180.0", message = "Invalid longitude")
    private Double longitude;

    // ==========================================
    // VEHICLE SPEED (KM/H)
    // ==========================================

    @PositiveOrZero(message = "Speed cannot be negative")
    private Double vehicleSpeed;

    // ==========================================
    // GPS ACCURACY (METRES)
    // ==========================================

    @PositiveOrZero(message = "Accuracy cannot be negative")
    private Double gpsAccuracy;

    // ==========================================
    // VEHICLE DIRECTION (DEGREES)
    // ==========================================

    @DecimalMin(value = "0.0", message = "Invalid heading")
    @DecimalMax(
            value = "360.0",
            inclusive = false,
            message = "Invalid heading"
    )
    private Double heading;

    // ==========================================
    // LOCATION NAME
    // ==========================================

    @Size(max = 255, message = "Location name is too long")
    private String currentLocation;

    // ==========================================
    // TRACKING REMARKS
    // ==========================================

    @Size(max = 1000, message = "Remarks are too long")
    private String remarks;

}