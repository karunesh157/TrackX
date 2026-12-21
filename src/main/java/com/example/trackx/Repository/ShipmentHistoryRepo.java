package com.example.trackx.Repository;

import com.example.trackx.Entity.ShipmentHistory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShipmentHistoryRepo
        extends JpaRepository<ShipmentHistory, Long> {

    // Get complete shipment history
    // Latest update appears first

    List<ShipmentHistory>
    findByShipment_IdOrderByUpdatedAtDescIdDesc(
            Long shipmentId
    );

    // Get shipment history in chronological order

    List<ShipmentHistory>
    findByShipment_IdOrderByUpdatedAtAscIdAsc(
            Long shipmentId
    );

    // Get latest shipment update

    Optional<ShipmentHistory>
    findFirstByShipment_IdOrderByUpdatedAtDescIdDesc(
            Long shipmentId
    );

    // Get history using tracking number

    List<ShipmentHistory>
    findByShipment_TrackingNumberOrderByUpdatedAtDescIdDesc(
            String trackingNumber
    );

    // Count shipment history records

    long countByShipment_Id(Long shipmentId);

    // Delete history before deleting shipment

    void deleteByShipment_Id(Long shipmentId);
}