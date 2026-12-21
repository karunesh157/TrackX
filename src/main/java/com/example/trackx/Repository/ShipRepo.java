package com.example.trackx.Repository;

import com.example.trackx.Entity.Shipment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShipRepo extends JpaRepository<Shipment, Long> {

    // ==========================================
    // TRACKING NUMBER
    // ==========================================

    Optional<Shipment> findByTrackingNumber(
            String trackingNumber
    );

    // ==========================================
    // CUSTOMER SHIPMENTS
    // ==========================================

    List<Shipment> findByCustomerEmailIgnoreCase(
            String customerEmail
    );

    Page<Shipment> findByCustomerEmailIgnoreCase(
            String customerEmail,
            Pageable pageable
    );

    // ==========================================
    // DELIVERY AGENT SHIPMENTS
    // ==========================================

    List<Shipment> findByDeliveryAgentId(
            Long deliveryAgentId
    );

    Page<Shipment> findByDeliveryAgentId(
            Long deliveryAgentId,
            Pageable pageable
    );

    List<Shipment> findByDeliveryAgentEmailIgnoreCase(
            String deliveryAgentEmail
    );

    List<Shipment> findByDeliveryAgentIdAndStatus(
            Long deliveryAgentId,
            String status
    );

    List<Shipment> findByDeliveryAgentIdAndStatusNot(
            Long deliveryAgentId,
            String status
    );

    Optional<Shipment> findByIdAndDeliveryAgentId(
            Long id,
            Long deliveryAgentId
    );

    // ==========================================
    // LIVE GPS TRACKING
    // ==========================================

    List<Shipment> findByLiveTrackingActiveTrue();

    List<Shipment>
    findByDeliveryAgentIdAndLiveTrackingActiveTrue(
            Long deliveryAgentId
    );

    boolean existsByIdAndDeliveryAgentId(
            Long id,
            Long deliveryAgentId
    );

    // ==========================================
    // DELIVERY AGENT STATISTICS
    // ==========================================

    long countByDeliveryAgentId(
            Long deliveryAgentId
    );

    long countByDeliveryAgentIdAndStatus(
            Long deliveryAgentId,
            String status
    );

    long countByDeliveryAgentIdAndLiveTrackingActiveTrue(
            Long deliveryAgentId
    );

    // ==========================================
    // UNASSIGNED SHIPMENTS
    // ==========================================

    List<Shipment> findByDeliveryAgentIdIsNull();

    List<Shipment> findByDeliveryAgentIdIsNullAndStatusNot(
            String status
    );

    // ==========================================
    // ADMIN SEARCH AND FILTER
    // ==========================================

    @Query("""
            SELECT s FROM Shipment s
            WHERE
            (
                :search = ''
                OR LOWER(s.customerName)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.destination)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.trackingNumber)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.sourceLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.currentLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR CAST(s.id AS string)
                    LIKE CONCAT('%', :search, '%')
            )
            AND
            (
                :status = 'ALL'
                OR s.status = :status
            )
            """)
    Page<Shipment> searchShipments(
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable
    );

    // ==========================================
    // CUSTOMER SEARCH AND FILTER
    // ==========================================

    @Query("""
            SELECT s FROM Shipment s
            WHERE LOWER(s.customerEmail) = LOWER(:email)
            AND
            (
                :search = ''
                OR LOWER(s.customerName)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.destination)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.trackingNumber)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.sourceLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.currentLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR CAST(s.id AS string)
                    LIKE CONCAT('%', :search, '%')
            )
            AND
            (
                :status = 'ALL'
                OR s.status = :status
            )
            """)
    Page<Shipment> searchMyShipments(
            @Param("email") String email,
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable
    );

    // ==========================================
    // DELIVERY AGENT SEARCH AND FILTER
    // ==========================================

    @Query("""
            SELECT s FROM Shipment s
            WHERE s.deliveryAgentId = :agentId
            AND
            (
                :search = ''
                OR LOWER(s.customerName)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.receiverName)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.destination)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.trackingNumber)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.sourceLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(s.currentLocation)
                    LIKE LOWER(CONCAT('%', :search, '%'))
                OR CAST(s.id AS string)
                    LIKE CONCAT('%', :search, '%')
            )
            AND
            (
                :status = 'ALL'
                OR s.status = :status
            )
            """)
    Page<Shipment> searchAssignedShipments(
            @Param("agentId") Long agentId,
            @Param("search") String search,
            @Param("status") String status,
            Pageable pageable
    );
}