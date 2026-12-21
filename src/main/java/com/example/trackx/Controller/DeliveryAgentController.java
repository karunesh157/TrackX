package com.example.trackx.Controller;

import com.example.trackx.DTO.AssignDeliveryAgentDto;
import com.example.trackx.DTO.CreateDeliveryAgentDto;
import com.example.trackx.DTO.DeliveryAgentResponseDto;

import com.example.trackx.Entity.Shipment;

import com.example.trackx.Service.DeliveryAgentService;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DeliveryAgentController {

    private final DeliveryAgentService deliveryAgentService;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public DeliveryAgentController(
            DeliveryAgentService deliveryAgentService
    ) {

        this.deliveryAgentService = deliveryAgentService;
    }

    // ==========================================
    // ADMIN: CREATE DELIVERY AGENT
    // ==========================================

    @PostMapping("/admin/delivery-agents")
    public ResponseEntity<DeliveryAgentResponseDto>
    createDeliveryAgent(
            @Valid @RequestBody CreateDeliveryAgentDto dto
    ) {

        DeliveryAgentResponseDto agent =
                deliveryAgentService.createDeliveryAgent(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(agent);
    }

    // ==========================================
    // ADMIN: GET ALL DELIVERY AGENTS
    // ==========================================

    @GetMapping("/admin/delivery-agents")
    public ResponseEntity<List<DeliveryAgentResponseDto>>
    getAllDeliveryAgents() {

        return ResponseEntity.ok(
                deliveryAgentService.getAllDeliveryAgents()
        );
    }

    // ==========================================
    // ADMIN: GET DELIVERY AGENT BY ID
    // ==========================================

    @GetMapping("/admin/delivery-agents/{agentId}")
    public ResponseEntity<DeliveryAgentResponseDto>
    getDeliveryAgentById(
            @PathVariable Long agentId
    ) {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getDeliveryAgentById(agentId)
        );
    }

    // ==========================================
    // ADMIN: ASSIGN DELIVERY AGENT
    // ==========================================

    @PatchMapping("/shipments/{shipmentId}/assign-agent")
    public ResponseEntity<Shipment>
    assignDeliveryAgent(
            @PathVariable Long shipmentId,
            @Valid @RequestBody AssignDeliveryAgentDto dto
    ) {

        Shipment shipment =
                deliveryAgentService.assignDeliveryAgent(
                        shipmentId,
                        dto.getDeliveryAgentId()
                );

        return ResponseEntity.ok(shipment);
    }

    // ==========================================
    // ADMIN: REMOVE DELIVERY AGENT ASSIGNMENT
    // ==========================================

    @PatchMapping("/shipments/{shipmentId}/unassign-agent")
    public ResponseEntity<Shipment>
    unassignDeliveryAgent(
            @PathVariable Long shipmentId
    ) {

        return ResponseEntity.ok(
                deliveryAgentService
                        .unassignDeliveryAgent(shipmentId)
        );
    }

    // ==========================================
    // ADMIN: GET SHIPMENTS ASSIGNED TO AN AGENT
    // ==========================================

    @GetMapping("/admin/delivery-agents/{agentId}/shipments")
    public ResponseEntity<List<Shipment>>
    getAssignedShipments(
            @PathVariable Long agentId
    ) {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getAssignedShipments(agentId)
        );
    }

    // ==========================================
    // ADMIN: GET UNASSIGNED SHIPMENTS
    // ==========================================

    @GetMapping("/admin/shipments/unassigned")
    public ResponseEntity<List<Shipment>>
    getUnassignedShipments() {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getUnassignedShipments()
        );
    }

    // ==========================================
    // AGENT: GET MY PROFILE
    // ==========================================

    @GetMapping("/agent/profile")
    public ResponseEntity<DeliveryAgentResponseDto>
    getMyProfile() {

        return ResponseEntity.ok(
                deliveryAgentService.getMyProfile()
        );
    }

    // ==========================================
    // AGENT: GET MY ASSIGNED SHIPMENTS
    // ==========================================

    @GetMapping("/agent/shipments")
    public ResponseEntity<List<Shipment>>
    getMyAssignedShipments() {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getMyAssignedShipments()
        );
    }

    // ==========================================
    // AGENT: GET MY ACTIVE SHIPMENTS
    // ==========================================

    @GetMapping("/agent/shipments/active")
    public ResponseEntity<List<Shipment>>
    getMyActiveShipments() {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getMyActiveShipments()
        );
    }

    // ==========================================
    // AGENT: GET MY DELIVERED SHIPMENTS
    // ==========================================

    @GetMapping("/agent/shipments/delivered")
    public ResponseEntity<List<Shipment>>
    getMyDeliveredShipments() {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getMyDeliveredShipments()
        );
    }

    // ==========================================
    // AGENT: GET ACTIVELY TRACKED SHIPMENTS
    // ==========================================

    @GetMapping("/agent/shipments/live")
    public ResponseEntity<List<Shipment>>
    getMyLiveTrackingShipments() {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getMyLiveTrackingShipments()
        );
    }

    // ==========================================
    // AGENT: GET SINGLE ASSIGNED SHIPMENT
    // ==========================================

    @GetMapping("/agent/shipments/{shipmentId}")
    public ResponseEntity<Shipment>
    getMyAssignedShipment(
            @PathVariable Long shipmentId
    ) {

        return ResponseEntity.ok(
                deliveryAgentService
                        .getMyAssignedShipment(shipmentId)
        );
    }

    // ==========================================
    // AGENT: PAGINATION, SEARCH AND FILTER
    // ==========================================

    @GetMapping("/agent/shipments/paginated")
    public ResponseEntity<Page<Shipment>>
    getMyPaginatedShipments(

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "5")
            int size,

            @RequestParam(defaultValue = "")
            String search,

            @RequestParam(defaultValue = "ALL")
            String status,

            @RequestParam(defaultValue = "id")
            String sortBy,

            @RequestParam(defaultValue = "desc")
            String direction
    ) {

        Page<Shipment> shipments =
                deliveryAgentService
                        .getMyPaginatedShipments(
                                page,
                                size,
                                search,
                                status,
                                sortBy,
                                direction
                        );

        return ResponseEntity.ok(shipments);
    }
}