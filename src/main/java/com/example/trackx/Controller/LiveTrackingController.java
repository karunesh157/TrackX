package com.example.trackx.Controller;

import com.example.trackx.DTO.LiveLocationDto;
import com.example.trackx.Entity.Shipment;
import com.example.trackx.Service.LiveTrackingService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class LiveTrackingController {

    private final LiveTrackingService liveTrackingService;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public LiveTrackingController(
            LiveTrackingService liveTrackingService
    ) {

        this.liveTrackingService = liveTrackingService;
    }

    // ==========================================
    // DELIVERY AGENT: START LIVE TRACKING
    // ==========================================

    @PostMapping("/agent/shipments/{shipmentId}/tracking/start")
    public ResponseEntity<Shipment> startTracking(
            @PathVariable Long shipmentId
    ) {

        Shipment shipment =
                liveTrackingService.startTracking(
                        shipmentId
                );

        return ResponseEntity.ok(shipment);
    }

    // ==========================================
    // DELIVERY AGENT: UPDATE LIVE GPS LOCATION
    // ==========================================

    @PatchMapping("/agent/shipments/{shipmentId}/tracking/location")
    public ResponseEntity<Shipment> updateLiveLocation(

            @PathVariable Long shipmentId,

            @Valid @RequestBody LiveLocationDto dto
    ) {

        Shipment shipment =
                liveTrackingService.updateLiveLocation(
                        shipmentId,
                        dto
                );

        return ResponseEntity.ok(shipment);
    }

    // ==========================================
    // DELIVERY AGENT: STOP LIVE TRACKING
    // ==========================================

    @PostMapping("/agent/shipments/{shipmentId}/tracking/stop")
    public ResponseEntity<Shipment> stopTracking(
            @PathVariable Long shipmentId
    ) {

        Shipment shipment =
                liveTrackingService.stopTracking(
                        shipmentId
                );

        return ResponseEntity.ok(shipment);
    }

    // ==========================================
    // ADMIN, CUSTOMER AND ASSIGNED AGENT:
    // GET LIVE TRACKING INFORMATION
    // ==========================================

    @GetMapping("/shipments/{shipmentId}/tracking")
    public ResponseEntity<Shipment> getTrackingInformation(
            @PathVariable Long shipmentId
    ) {

        Shipment shipment =
                liveTrackingService.getTrackingInformation(
                        shipmentId
                );

        return ResponseEntity.ok(shipment);
    }
}