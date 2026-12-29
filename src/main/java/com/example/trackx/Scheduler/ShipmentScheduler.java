package com.example.trackx.Scheduler;

import com.example.trackx.Entity.Shipment;
import com.example.trackx.Repository.ShipRepo;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Component
@RequiredArgsConstructor
@Slf4j
public class ShipmentScheduler {

    private final ShipRepo shipRepo;

    // ==========================================
    // CHECK SHIPMENTS EVERY ONE MINUTE
    // ==========================================

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void processAutomaticShipments() {

        LocalDateTime now = LocalDateTime.now();

        List<Shipment> shipments =
                shipRepo.findShipmentsDueForProgress(now);

        if (shipments.isEmpty()) {
            return;
        }

        for (Shipment shipment : shipments) {

            // Process overdue stages after server restart

            while (
                    Boolean.TRUE.equals(
                            shipment.getAutoProgressEnabled()
                    )
                            && shipment.getNextStatusUpdateAt() != null
                            && !shipment.getNextStatusUpdateAt()
                            .isAfter(now)
            ) {

                updateShipmentStatus(shipment);
            }

            shipRepo.save(shipment);
        }
    }

    // ==========================================
    // AUTOMATIC STATUS PROGRESSION
    // ==========================================

    private void updateShipmentStatus(Shipment shipment) {

        LocalDateTime startedAt =
                shipment.getAutoProgressStartedAt();

        LocalDateTime stageTime =
                shipment.getNextStatusUpdateAt();

        String oldStatus = shipment.getStatus();

        String status = oldStatus
                .trim()
                .toUpperCase(Locale.ROOT);

        switch (status) {

            // ==================================
            // PENDING -> CONFIRMED
            // After 30 minutes
            // ==================================

            case "PENDING":

                shipment.setStatus("CONFIRMED");

                shipment.setConfirmedAt(stageTime);

                shipment.setTrackingRemarks(
                        "Simulated booking confirmation."
                );

                shipment.setNextStatusUpdateAt(
                        startedAt.plusHours(2)
                );

                break;

            // ==================================
            // CONFIRMED -> PICKED_UP
            // After 2 hours
            // ==================================

            case "CONFIRMED":

                shipment.setStatus("PICKED_UP");

                shipment.setPickedUpAt(stageTime);

                shipment.setTrackingRemarks(
                        "Simulated package pickup."
                );

                shipment.setNextStatusUpdateAt(
                        startedAt.plusHours(6)
                );

                break;

            // ==================================
            // PICKED_UP -> IN_TRANSIT
            // After 6 hours
            // ==================================

            case "PICKED_UP":

                shipment.setStatus("IN_TRANSIT");

                shipment.setTrackingRemarks(
                        "Simulated shipment in transit."
                );

                shipment.setInTransitAt(stageTime);

                shipment.setNextStatusUpdateAt(
                        startedAt.plusHours(24)
                );

                break;

            // ==================================
            // IN_TRANSIT -> OUT_FOR_DELIVERY
            // After 24 hours
            // ==================================

            case "IN_TRANSIT":

                shipment.setStatus("OUT_FOR_DELIVERY");

                shipment.setOutForDeliveryAt(stageTime);

                shipment.setTrackingRemarks(
                        "Simulated out for delivery."
                );

                shipment.setNextStatusUpdateAt(
                        startedAt.plusHours(48)
                );

                break;

            // ==================================
            // OUT_FOR_DELIVERY -> DELIVERED
            // After 48 hours
            // ==================================

            case "OUT_FOR_DELIVERY":

                shipment.setStatus("DELIVERED");

                shipment.setDeliveredAt(stageTime);

                shipment.setActualDeliveryDate(
                        stageTime.toLocalDate()
                );

                shipment.setTrackingRemarks(
                        "Simulated delivery completed."
                );

                shipment.setAutoProgressEnabled(false);

                shipment.setNextStatusUpdateAt(null);

                break;

            // ==================================
            // STOP UNSUPPORTED STATUSES
            // ==================================

            default:

                shipment.setAutoProgressEnabled(false);

                shipment.setNextStatusUpdateAt(null);

                return;
        }

        shipment.setUpdatedBy("SYSTEM");

        shipment.setLastUpdated(LocalDateTime.now());

        log.info(
                "Automatic shipment update: {} | {} -> {}",
                shipment.getTrackingNumber(),
                oldStatus,
                shipment.getStatus()
        );
    }
}
