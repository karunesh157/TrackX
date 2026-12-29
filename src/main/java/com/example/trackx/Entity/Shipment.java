package com.example.trackx.Entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "shipments")
@Getter
@Setter
@NoArgsConstructor
public class Shipment {

    // ==========================================
    // SHIPMENT IDENTIFICATION
    // ==========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, updatable = false)
    private String trackingNumber;

    // ==========================================
    // CUSTOMER INFORMATION
    // ==========================================

    private String customerName;

    private String customerEmail;

    private String customerPhone;

    // ==========================================
    // PICKUP INFORMATION
    // ==========================================

    private String sourceLocation;

    private String pickupAddress;

    private Double sourceLatitude;

    private Double sourceLongitude;

    // ==========================================
    // RECEIVER INFORMATION
    // ==========================================

    private String receiverName;

    private String receiverPhone;

    // ==========================================
    // DESTINATION INFORMATION
    // ==========================================

    private String destination;

    private String deliveryAddress;

    private Double destinationLatitude;

    private Double destinationLongitude;

    // ==========================================
    // PACKAGE INFORMATION
    // ==========================================

    private String packageType;

    @Column(length = 1000)
    private String packageDescription;

    private Double packageWeight;

    private String courierPartner;

    // ==========================================
    // SHIPMENT STATUS
    // ==========================================

    private String status = "PENDING";

    // ==========================================
    // AUTOMATIC SHIPMENT PROGRESSION
    // ==========================================

    private Boolean autoProgressEnabled = false;

    private LocalDateTime autoProgressStartedAt;

    private LocalDateTime nextStatusUpdateAt;

    // ==========================================
    // CURRENT LOCATION
    // ==========================================

    private String currentLocation;

    private Double latitude;

    private Double longitude;

    private LocalDateTime locationUpdatedAt;

    // ==========================================
    // DELIVERY AGENT INFORMATION
    // ==========================================

    private Long deliveryAgentId;

    private String deliveryAgentName;

    private String deliveryAgentEmail;

    private LocalDateTime agentAssignedAt;

    // ==========================================
    // LIVE GPS TRACKING
    // ==========================================

    private Boolean liveTrackingActive = false;

    private LocalDateTime trackingStartedAt;

    private LocalDateTime trackingStoppedAt;

    private LocalDateTime lastGpsUpdateAt;

    // Vehicle speed in kilometres per hour

    private Double vehicleSpeed;

    // GPS accuracy in metres

    private Double gpsAccuracy;

    // Vehicle direction in degrees (0–360)

    private Double heading;

    // ==========================================
    // ROUTE AND ESTIMATED ARRIVAL
    // ==========================================

    // Distance in kilometres

    private Double remainingDistance;

    // Estimated remaining travel time in minutes

    private Long estimatedTravelTime;

    private LocalDateTime estimatedArrivalTime;

    // ==========================================
    // DELIVERY DATES
    // ==========================================

    private LocalDate shipmentDate;

    private LocalDate expectedDeliveryDate;

    private LocalDate actualDeliveryDate;

    // ==========================================
    // SHIPMENT STAGE TIMESTAMPS
    // ==========================================

    @Column(updatable = false)
    private LocalDateTime bookedAt;

    private LocalDateTime confirmedAt;

    private LocalDateTime pickedUpAt;

    private LocalDateTime inTransitAt;

    private LocalDateTime outForDeliveryAt;

    private LocalDateTime deliveredAt;

    private LocalDateTime lastUpdated;

    // ==========================================
    // ADDITIONAL INFORMATION
    // ==========================================

    @Column(length = 1000)
    private String trackingRemarks;

    private String updatedBy;

    // ==========================================
    // BEFORE INSERT
    // ==========================================

    @PrePersist
    public void beforeInsert() {

        LocalDateTime now = LocalDateTime.now();

        if (trackingNumber == null ||
                trackingNumber.isBlank()) {

            trackingNumber =
                    "TRK-" + UUID.randomUUID()
                            .toString()
                            .toUpperCase();
        }

        if (status == null || status.isBlank()) {

            status = "PENDING";
        }

        if (shipmentDate == null) {

            shipmentDate = LocalDate.now();
        }

        if (currentLocation == null ||
                currentLocation.isBlank()) {

            currentLocation = sourceLocation;
        }

        if (bookedAt == null) {

            bookedAt = now;
        }

        if (liveTrackingActive == null) {

            liveTrackingActive = false;
        }

        if (autoProgressEnabled == null) {

            autoProgressEnabled = false;
        }

        lastUpdated = now;

        updateDeliveryInformation();
    }

    // ==========================================
    // BEFORE UPDATE
    // ==========================================

    @PreUpdate
    public void beforeUpdate() {

        lastUpdated = LocalDateTime.now();

        if (liveTrackingActive == null) {

            liveTrackingActive = false;
        }

        if (autoProgressEnabled == null) {

            autoProgressEnabled = false;
        }

        updateDeliveryInformation();
    }

    // ==========================================
    // AUTOMATIC DELIVERY INFORMATION
    // ==========================================

    private void updateDeliveryInformation() {

        if ("DELIVERED".equalsIgnoreCase(status)) {

            LocalDateTime now = LocalDateTime.now();

            if (actualDeliveryDate == null) {

                actualDeliveryDate = LocalDate.now();
            }

            if (deliveredAt == null) {

                deliveredAt = now;
            }

            currentLocation = destination;

            // Automatically stop GPS tracking

            if (Boolean.TRUE.equals(liveTrackingActive)) {

                liveTrackingActive = false;

                trackingStoppedAt = now;
            }

            vehicleSpeed = 0.0;

            remainingDistance = 0.0;

            estimatedTravelTime = 0L;

            estimatedArrivalTime = deliveredAt;

            // Stop automatic shipment progression

            autoProgressEnabled = false;

            nextStatusUpdateAt = null;
        }

        // Stop automation for cancelled shipments

        if ("CANCELLED".equalsIgnoreCase(status) ||
                "CANCELED".equalsIgnoreCase(status)) {

            autoProgressEnabled = false;

            nextStatusUpdateAt = null;
        }
    }
}
