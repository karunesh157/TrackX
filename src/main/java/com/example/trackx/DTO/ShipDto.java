package com.example.trackx.DTO;

import jakarta.validation.constraints.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class ShipDto {

    // ==========================================
    // CUSTOMER INFORMATION
    // ==========================================

    @NotBlank(message = "Customer name is required")
    private String customerName;

    @NotBlank(message = "Customer email is required")
    @Email(message = "Enter a valid email address")
    private String customerEmail;

    // ==========================================
    // LOCATION INFORMATION
    // ==========================================

    @NotBlank(message = "Source location is required")
    private String sourceLocation;

    @NotBlank(message = "Destination is required")
    private String destination;

    private String currentLocation;

    @NotBlank(message = "Delivery address is required")
    private String deliveryAddress;

    // ==========================================
    // PACKAGE INFORMATION
    // ==========================================

    private String courierPartner;

    @Positive(message = "Package weight must be positive")
    private Double packageWeight;

    // ==========================================
    // SHIPMENT STATUS
    // ==========================================

    @Pattern(
            regexp = "PENDING|CONFIRMED|PICKED_UP|IN_TRANSIT|OUT_FOR_DELIVERY|DELIVERED",
            message = "Invalid shipment status"
    )
    private String status = "PENDING";

    // ==========================================
    // SHIPMENT DATES
    // ==========================================

    private LocalDate shipmentDate;

    @NotNull(message = "Expected delivery date is required")
    private LocalDate expectedDeliveryDate;

    @PastOrPresent(
            message = "Actual delivery date cannot be in the future"
    )
    private LocalDate actualDeliveryDate;

    // ==========================================
    // CURRENT GPS COORDINATES
    // ==========================================

    @DecimalMin(value = "-90.0")
    @DecimalMax(value = "90.0")
    private Double latitude;

    @DecimalMin(value = "-180.0")
    @DecimalMax(value = "180.0")
    private Double longitude;

    // ==========================================
    // SOURCE GPS COORDINATES
    // ==========================================

    @DecimalMin(value = "-90.0")
    @DecimalMax(value = "90.0")
    private Double sourceLatitude;

    @DecimalMin(value = "-180.0")
    @DecimalMax(value = "180.0")
    private Double sourceLongitude;

    // ==========================================
    // DESTINATION GPS COORDINATES
    // ==========================================

    @DecimalMin(value = "-90.0")
    @DecimalMax(value = "90.0")
    private Double destinationLatitude;

    @DecimalMin(value = "-180.0")
    @DecimalMax(value = "180.0")
    private Double destinationLongitude;

    // ==========================================
    // TRACKING INFORMATION
    // ==========================================

    @Size(
            max = 1000,
            message = "Tracking remarks cannot exceed 1000 characters"
    )
    private String trackingRemarks;
}