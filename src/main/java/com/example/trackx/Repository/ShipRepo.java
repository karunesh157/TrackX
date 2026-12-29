package com.example.trackx.Repository;

import com.example.trackx.Entity.Shipment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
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
    // AUTOMATIC SHIPMENT PROGRESSION
    // ==========================================

    List<Shipment> findByAutoProgressEnabledTrue();

    long countByAutoProgressEnabledTrue();

    @Query("""
            SELECT s FROM Shipment s
            WHERE s.autoProgressEnabled = true
            AND s.autoProgressStartedAt IS NOT NULL
            AND s.nextStatusUpdateAt IS NOT NULL
            AND s.nextStatusUpdateAt <= :currentTime
            AND UPPER(s.status) IN (
                'PENDING',
                'CONFIRMED',
                'PICKED_UP',
                'IN_TRANSIT',
                'OUT_FOR_DELIVERY'
            )
            ORDER BY s.nextStatusUpdateAt ASC
            """)
    List<Shipment> findShipmentsDueForProgress(
            @Param("currentTime")
            LocalDateTime currentTime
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

    // ==========================================
    // REPORTS AND ANALYTICS
    // ==========================================

    // Count shipments by status

    long countByStatusIgnoreCase(
            String status
    );

    // Find shipments by status

    List<Shipment> findByStatusIgnoreCase(
            String status
    );

    // Find shipments within date range

    List<Shipment> findByShipmentDateBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    // Count shipments within date range

    long countByShipmentDateBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    // Count shipments by status and date range

    long countByStatusIgnoreCaseAndShipmentDateBetween(
            String status,
            LocalDate startDate,
            LocalDate endDate
    );

    // Find delayed shipments

    @Query("""
            SELECT s FROM Shipment s
            WHERE s.expectedDeliveryDate < :today
            AND UPPER(s.status) NOT IN (
                'DELIVERED',
                'CANCELLED',
                'CANCELED'
            )
            """)
    List<Shipment> findDelayedShipments(
            @Param("today") LocalDate today
    );

    // Destination-wise shipment statistics

    @Query("""
            SELECT s.destination, COUNT(s)
            FROM Shipment s
            GROUP BY s.destination
            ORDER BY COUNT(s) DESC
            """)
    List<Object[]> getDestinationStatistics();

    // Status-wise shipment statistics

    @Query("""
            SELECT s.status, COUNT(s)
            FROM Shipment s
            GROUP BY s.status
            """)
    List<Object[]> getStatusStatistics();

    // Find shipments delivered within date range

    List<Shipment>
    findByStatusIgnoreCaseAndActualDeliveryDateBetween(
            String status,
            LocalDate startDate,
            LocalDate endDate
    );

    // Count delayed shipments within date range

    @Query("""
            SELECT COUNT(s) FROM Shipment s
            WHERE s.shipmentDate BETWEEN :startDate AND :endDate
            AND s.expectedDeliveryDate < :today
            AND UPPER(s.status) NOT IN (
                'DELIVERED',
                'CANCELLED',
                'CANCELED'
            )
            """)
    long countDelayedShipmentsByDateRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("today") LocalDate today
    );

    // Calculate total package weight

    @Query("""
            SELECT COALESCE(SUM(s.packageWeight), 0.0)
            FROM Shipment s
            WHERE s.shipmentDate BETWEEN :startDate AND :endDate
            """)
    Double getTotalPackageWeight(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}