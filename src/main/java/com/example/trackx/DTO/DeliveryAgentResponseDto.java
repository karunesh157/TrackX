package com.example.trackx.DTO;

import com.example.trackx.Entity.Role;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DeliveryAgentResponseDto {

    // ==========================================
    // DELIVERY AGENT INFORMATION
    // ==========================================

    private Long id;

    private String name;

    private String email;

    private Role role;

    // ==========================================
    // DELIVERY STATISTICS
    // ==========================================

    private long totalAssignedShipments;

    private long pendingShipments;

    private long pickedUpShipments;

    private long inTransitShipments;

    private long outForDeliveryShipments;

    private long deliveredShipments;

    private long activeTrackingShipments;

}