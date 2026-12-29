package com.example.trackx.Controller;

import com.example.trackx.DTO.BookingDto;
import com.example.trackx.DTO.ShipDto;
import com.example.trackx.Entity.Shipment;
import com.example.trackx.Entity.ShipmentHistory;
import com.example.trackx.Service.ShipService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class ShipController {

    private final ShipService shipService;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public ShipController(ShipService shipService) {

        this.shipService = shipService;
    }

    // ==========================================
    // ADMIN ADD SHIPMENT
    // ==========================================

    @PostMapping("/shipments")
    public ResponseEntity<Shipment> addShipment(
            @Valid @RequestBody ShipDto dto
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(shipService.add(dto));
    }

    // ==========================================
    // CUSTOMER BOOK SHIPMENT
    // ==========================================

    @PostMapping("/shipments/book")
    public ResponseEntity<Shipment> bookShipment(
            @Valid @RequestBody BookingDto dto
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(shipService.bookShipment(dto));
    }

    // ==========================================
    // GET ALL SHIPMENTS
    // ==========================================

    @GetMapping("/shipments")
    public ResponseEntity<List<Shipment>> getAllShipments() {

        return ResponseEntity.ok(
                shipService.getAll()
        );
    }

    // ==========================================
    // GET SHIPMENT BY ID
    // ==========================================

    @GetMapping("/shipments/{id}")
    public ResponseEntity<Shipment> getShipmentById(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                shipService.getById(id)
        );
    }

    // ==========================================
    // GET CUSTOMER SHIPMENTS
    // ==========================================

    @GetMapping("/shipments/my")
    public ResponseEntity<List<Shipment>> getMyShipments() {

        return ResponseEntity.ok(
                shipService.getMyShipments()
        );
    }

    // ==========================================
    // UPDATE COMPLETE SHIPMENT
    // ==========================================

    @PutMapping("/shipments/{id}")
    public ResponseEntity<Shipment> updateShipment(
            @PathVariable Long id,
            @Valid @RequestBody ShipDto dto
    ) {

        return ResponseEntity.ok(
                shipService.update(id, dto)
        );
    }

    // ==========================================
    // DELETE SHIPMENT
    // ==========================================

    @DeleteMapping("/shipments/{id}")
    public ResponseEntity<Void> deleteShipment(
            @PathVariable Long id
    ) {

        shipService.delete(id);

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // TRACK SHIPMENT
    // ==========================================

    @GetMapping("/shipments/track/{trackingNumber}")
    public ResponseEntity<Shipment> trackShipment(
            @PathVariable String trackingNumber
    ) {

        return ResponseEntity.ok(
                shipService.trackShipment(trackingNumber)
        );
    }

    // ==========================================
    // UPDATE MANUAL LOCATION
    // ==========================================

    @PatchMapping("/shipments/{id}/location")
    public ResponseEntity<Shipment> updateLocation(
            @PathVariable Long id,
            @Valid @RequestBody LocationRequest request
    ) {

        return ResponseEntity.ok(
                shipService.updateLocation(
                        id,
                        request.currentLocation()
                )
        );
    }

    // ==========================================
    // UPDATE SHIPMENT STATUS
    // ==========================================

    @PatchMapping("/shipments/{id}/status")
    public ResponseEntity<Shipment> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusRequest request
    ) {

        return ResponseEntity.ok(
                shipService.updateStatus(
                        id,
                        request.status()
                )
        );
    }

    // ==========================================
    // UPDATE LIVE GPS LOCATION
    // ==========================================

    @PatchMapping("/shipments/{id}/live-location")
    public ResponseEntity<Shipment> updateLiveLocation(
            @PathVariable Long id,
            @Valid @RequestBody LiveLocationRequest request
    ) {

        return ResponseEntity.ok(
                shipService.updateLiveLocation(
                        id,
                        request.latitude(),
                        request.longitude(),
                        request.currentLocation(),
                        request.remarks()
                )
        );
    }

    // ==========================================
    // UPDATE ACTUAL DELIVERY DATE
    // ==========================================

    @PatchMapping("/shipments/{id}/actual-delivery")
    public ResponseEntity<Shipment> updateActualDelivery(
            @PathVariable Long id,
            @Valid @RequestBody ActualDeliveryRequest request
    ) {

        return ResponseEntity.ok(
                shipService.updateActualDeliveryDate(
                        id,
                        request.actualDeliveryDate()
                )
        );
    }

    // ==========================================
    // GET HISTORY BY SHIPMENT ID
    // ==========================================

    @GetMapping("/shipments/{id}/history")
    public ResponseEntity<List<ShipmentHistory>> getShipmentHistory(
            @PathVariable Long id
    ) {

        return ResponseEntity.ok(
                shipService.getShipmentHistory(id)
        );
    }

    // ==========================================
    // GET HISTORY BY TRACKING NUMBER
    // ==========================================

    @GetMapping("/shipments/track/{trackingNumber}/history")
    public ResponseEntity<List<ShipmentHistory>> getTrackingHistory(
            @PathVariable String trackingNumber
    ) {

        return ResponseEntity.ok(
                shipService.getTrackingHistory(
                        trackingNumber
                )
        );
    }

    // ==========================================
    // PAGINATION, SEARCH, FILTER AND SORT
    // ==========================================

    @GetMapping("/shipments/paginated")
    public ResponseEntity<Page<Shipment>> getPaginatedShipments(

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

        return ResponseEntity.ok(
                shipService.getPaginatedShipments(
                        page,
                        size,
                        search,
                        status,
                        sortBy,
                        direction
                )
        );
    }

    // ==========================================
    // LOCATION REQUEST DTO
    // ==========================================

    public record LocationRequest(

            @NotBlank(
                    message = "Current location is required"
            )
            @Size(max = 255)
            String currentLocation

    ) {}

    // ==========================================
    // STATUS REQUEST DTO
    // ==========================================

    public record StatusRequest(

            @NotBlank(
                    message = "Shipment status is required"
            )
            @Pattern(
                    regexp = "PENDING|CONFIRMED|PICKED_UP|IN_TRANSIT|OUT_FOR_DELIVERY|DELIVERED",
                    message = "Invalid shipment status"
            )
            String status

    ) {}

    // ==========================================
    // LIVE LOCATION REQUEST DTO
    // ==========================================

    public record LiveLocationRequest(

            @NotNull(
                    message = "Latitude is required"
            )
            Double latitude,

            @NotNull(
                    message = "Longitude is required"
            )
            Double longitude,

            @Size(max = 255)
            String currentLocation,

            @Size(
                    max = 1000,
                    message = "Remarks cannot exceed 1000 characters"
            )
            String remarks

    ) {}

    // ==========================================
    // ACTUAL DELIVERY DATE REQUEST DTO
    // ==========================================

    public record ActualDeliveryRequest(

            @NotNull(
                    message = "Actual delivery date is required"
            )
            @PastOrPresent(
                    message = "Delivery date cannot be in the future"
            )
            LocalDate actualDeliveryDate

    ) {}
}
