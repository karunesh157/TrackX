package com.example.trackx.Entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonIgnore;

import java.time.LocalDateTime;

@Entity
@Table(name = "shipment_history")
@Getter
@Setter
@NoArgsConstructor
public class ShipmentHistory {

    // ==========================================
    // PRIMARY KEY
    // ==========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ==========================================
    // SHIPMENT RELATIONSHIP
    // ==========================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shipment_id", nullable = false)
    @JsonIgnore
    private Shipment shipment;

    // ==========================================
    // STATUS INFORMATION
    // ==========================================

    private String previousStatus;

    private String newStatus;

    private String eventType;

    // ==========================================
    // LOCATION INFORMATION
    // ==========================================

    private String previousLocation;

    private String currentLocation;

    private Double latitude;

    private Double longitude;

    // ==========================================
    // UPDATE INFORMATION
    // ==========================================

    @Column(length = 1000)
    private String description;

    private String updatedBy;

    // ==========================================
    // DATE AND TIME
    // ==========================================

    @Column(nullable = false, updatable = false)
    private LocalDateTime updatedAt;

    // ==========================================
    // AUTOMATIC TIMESTAMP
    // ==========================================

    @PrePersist
    public void beforeInsert() {

        if (updatedAt == null) {

            updatedAt = LocalDateTime.now();
        }
    }
}