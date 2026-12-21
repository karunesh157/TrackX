package com.example.trackx.Service;

import com.example.trackx.DTO.LiveLocationDto;

import com.example.trackx.Entity.Role;
import com.example.trackx.Entity.User;
import com.example.trackx.Entity.Shipment;
import com.example.trackx.Entity.ShipmentHistory;

import com.example.trackx.Repository.UserRepo;
import com.example.trackx.Repository.ShipRepo;
import com.example.trackx.Repository.ShipmentHistoryRepo;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class LiveTrackingService {

    private final ShipRepo shipRepo;

    private final UserRepo userRepo;

    private final ShipmentHistoryRepo historyRepo;

    private final ShipmentWebSocketService webSocketService;

    private static final double EARTH_RADIUS_KM = 6371.0;

    private static final List<String> TRACKABLE_STATUSES =
            List.of(
                    "PICKED_UP",
                    "IN_TRANSIT",
                    "OUT_FOR_DELIVERY"
            );

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public LiveTrackingService(
            ShipRepo shipRepo,
            UserRepo userRepo,
            ShipmentHistoryRepo historyRepo,
            ShipmentWebSocketService webSocketService
    ) {

        this.shipRepo = shipRepo;

        this.userRepo = userRepo;

        this.historyRepo = historyRepo;

        this.webSocketService = webSocketService;
    }

    // ==========================================
    // START LIVE GPS TRACKING
    // ==========================================

    @Transactional
    public Shipment startTracking(Long shipmentId) {

        User agent = getCurrentDeliveryAgent();

        Shipment shipment = findAssignedShipment(
                shipmentId,
                agent.getId()
        );

        validateTrackableStatus(shipment);

        if (Boolean.TRUE.equals(
                shipment.getLiveTrackingActive()
        )) {

            return shipment;
        }

        LocalDateTime now = LocalDateTime.now();

        shipment.setLiveTrackingActive(true);

        shipment.setTrackingStartedAt(now);

        shipment.setTrackingStoppedAt(null);

        shipment.setLastGpsUpdateAt(null);

        shipment.setVehicleSpeed(null);

        shipment.setGpsAccuracy(null);

        shipment.setHeading(null);

        shipment.setRemainingDistance(null);

        shipment.setEstimatedTravelTime(null);

        shipment.setEstimatedArrivalTime(null);

        shipment.setUpdatedBy(agent.getEmail());

        Shipment savedShipment =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                savedShipment,
                "TRACKING_STARTED",
                "Live GPS tracking started by "
                        + agent.getName(),
                shipment.getCurrentLocation(),
                agent.getEmail()
        );

        return savedShipment;
    }

    // ==========================================
    // RECEIVE LIVE GPS LOCATION
    // ==========================================

    @Transactional
    public Shipment updateLiveLocation(
            Long shipmentId,
            LiveLocationDto dto
    ) {

        User agent = getCurrentDeliveryAgent();

        Shipment shipment = findAssignedShipment(
                shipmentId,
                agent.getId()
        );

        validateTrackableStatus(shipment);

        if (!Boolean.TRUE.equals(
                shipment.getLiveTrackingActive()
        )) {

            throw new IllegalStateException(
                    "Start live tracking before sending GPS updates."
            );
        }

        validateGpsData(dto);

        String previousLocation =
                shipment.getCurrentLocation();

        LocalDateTime now = LocalDateTime.now();

        // ======================================
        // UPDATE GPS COORDINATES
        // ======================================

        shipment.setLatitude(dto.getLatitude());

        shipment.setLongitude(dto.getLongitude());

        shipment.setLocationUpdatedAt(now);

        shipment.setLastGpsUpdateAt(now);

        // ======================================
        // UPDATE VEHICLE INFORMATION
        // ======================================

        shipment.setVehicleSpeed(
                dto.getVehicleSpeed()
        );

        shipment.setGpsAccuracy(
                dto.getGpsAccuracy()
        );

        shipment.setHeading(
                dto.getHeading()
        );

        // ======================================
        // UPDATE LOCATION NAME
        // ======================================

        if (dto.getCurrentLocation() != null &&
                !dto.getCurrentLocation().isBlank()) {

            shipment.setCurrentLocation(
                    dto.getCurrentLocation().trim()
            );

        } else {

            shipment.setCurrentLocation(
                    "Live GPS location"
            );
        }

        // ======================================
        // UPDATE TRACKING REMARKS
        // ======================================

        if (dto.getRemarks() != null &&
                !dto.getRemarks().isBlank()) {

            shipment.setTrackingRemarks(
                    dto.getRemarks().trim()
            );
        }

        // ======================================
        // CALCULATE REMAINING DISTANCE
        // ======================================

        updateDistanceInformation(shipment);

        shipment.setUpdatedBy(agent.getEmail());

        Shipment savedShipment =
                shipRepo.saveAndFlush(shipment);

        // ======================================
        // SAVE GPS HISTORY
        // ======================================

        recordHistory(
                savedShipment,
                "GPS_UPDATED",
                "Live GPS location received from delivery agent.",
                previousLocation,
                agent.getEmail()
        );

        return savedShipment;
    }

    // ==========================================
    // STOP LIVE GPS TRACKING
    // ==========================================

    @Transactional
    public Shipment stopTracking(Long shipmentId) {

        User agent = getCurrentDeliveryAgent();

        Shipment shipment = findAssignedShipment(
                shipmentId,
                agent.getId()
        );

        if (!Boolean.TRUE.equals(
                shipment.getLiveTrackingActive()
        )) {

            return shipment;
        }

        shipment.setLiveTrackingActive(false);

        shipment.setTrackingStoppedAt(
                LocalDateTime.now()
        );

        shipment.setVehicleSpeed(null);

        shipment.setHeading(null);

        shipment.setEstimatedTravelTime(null);

        shipment.setEstimatedArrivalTime(null);

        shipment.setUpdatedBy(agent.getEmail());

        Shipment savedShipment =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                savedShipment,
                "TRACKING_STOPPED",
                "Live GPS tracking stopped by "
                        + agent.getName(),
                shipment.getCurrentLocation(),
                agent.getEmail()
        );

        return savedShipment;
    }

    // ==========================================
    // GET LIVE TRACKING INFORMATION
    // ==========================================

    @Transactional(readOnly = true)
    public Shipment getTrackingInformation(
            Long shipmentId
    ) {

        User currentUser = getCurrentUser();

        Shipment shipment = shipRepo.findById(shipmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Shipment not found."
                        )
                );

        boolean isAdmin =
                currentUser.getRole() == Role.ADMIN;

        boolean isCustomer =
                currentUser.getRole() == Role.USER
                        && currentUser.getEmail()
                        .equalsIgnoreCase(
                                shipment.getCustomerEmail()
                        );

        boolean isAssignedAgent =
                currentUser.getRole() == Role.DELIVERY_AGENT
                        && currentUser.getId()
                        .equals(
                                shipment.getDeliveryAgentId()
                        );

        if (!isAdmin &&
                !isCustomer &&
                !isAssignedAgent) {

            throw new AccessDeniedException(
                    "You cannot access this shipment."
            );
        }

        return shipment;
    }

    // ==========================================
    // CALCULATE DISTANCE INFORMATION
    // ==========================================

    private void updateDistanceInformation(
            Shipment shipment
    ) {

        Double currentLatitude =
                shipment.getLatitude();

        Double currentLongitude =
                shipment.getLongitude();

        Double destinationLatitude =
                shipment.getDestinationLatitude();

        Double destinationLongitude =
                shipment.getDestinationLongitude();

        if (currentLatitude == null ||
                currentLongitude == null ||
                destinationLatitude == null ||
                destinationLongitude == null) {

            shipment.setRemainingDistance(null);

            shipment.setEstimatedTravelTime(null);

            shipment.setEstimatedArrivalTime(null);

            return;
        }

        double distance = calculateDistance(
                currentLatitude,
                currentLongitude,
                destinationLatitude,
                destinationLongitude
        );

        double roundedDistance =
                Math.round(distance * 100.0) / 100.0;

        shipment.setRemainingDistance(
                roundedDistance
        );

        // Accurate road-based ETA will be added
        // later using a routing service.

        shipment.setEstimatedTravelTime(null);

        shipment.setEstimatedArrivalTime(null);
    }

    // ==========================================
    // HAVERSINE DISTANCE FORMULA
    // ==========================================

    private double calculateDistance(
            double latitude1,
            double longitude1,
            double latitude2,
            double longitude2
    ) {

        double latitudeDifference =
                Math.toRadians(
                        latitude2 - latitude1
                );

        double longitudeDifference =
                Math.toRadians(
                        longitude2 - longitude1
                );

        double a =

                Math.sin(latitudeDifference / 2)
                        * Math.sin(latitudeDifference / 2)

                        + Math.cos(Math.toRadians(latitude1))

                        * Math.cos(Math.toRadians(latitude2))

                        * Math.sin(longitudeDifference / 2)

                        * Math.sin(longitudeDifference / 2);

        a = Math.max(0.0, Math.min(1.0, a));

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return EARTH_RADIUS_KM * c;
    }

    // ==========================================
    // VALIDATE GPS DATA
    // ==========================================

    private void validateGpsData(
            LiveLocationDto dto
    ) {

        if (dto == null) {

            throw new IllegalArgumentException(
                    "GPS data is required."
            );
        }

        Double latitude = dto.getLatitude();

        Double longitude = dto.getLongitude();

        if (latitude == null ||
                !Double.isFinite(latitude) ||
                latitude < -90 ||
                latitude > 90) {

            throw new IllegalArgumentException(
                    "Invalid GPS latitude."
            );
        }

        if (longitude == null ||
                !Double.isFinite(longitude) ||
                longitude < -180 ||
                longitude > 180) {

            throw new IllegalArgumentException(
                    "Invalid GPS longitude."
            );
        }

        Double speed = dto.getVehicleSpeed();

        if (speed != null &&
                (!Double.isFinite(speed) || speed < 0)) {

            throw new IllegalArgumentException(
                    "Invalid vehicle speed."
            );
        }

        Double accuracy = dto.getGpsAccuracy();

        if (accuracy != null &&
                (!Double.isFinite(accuracy) || accuracy < 0)) {

            throw new IllegalArgumentException(
                    "Invalid GPS accuracy."
            );
        }

        Double heading = dto.getHeading();

        if (heading != null &&
                (!Double.isFinite(heading) ||
                        heading < 0 ||
                        heading >= 360)) {

            throw new IllegalArgumentException(
                    "Invalid GPS heading."
            );
        }

        if (dto.getCurrentLocation() != null &&
                dto.getCurrentLocation().length() > 255) {

            throw new IllegalArgumentException(
                    "Location name is too long."
            );
        }

        if (dto.getRemarks() != null &&
                dto.getRemarks().length() > 1000) {

            throw new IllegalArgumentException(
                    "Tracking remarks are too long."
            );
        }
    }

    // ==========================================
    // VALIDATE SHIPMENT STATUS
    // ==========================================

    private void validateTrackableStatus(
            Shipment shipment
    ) {

        if (!TRACKABLE_STATUSES.contains(
                shipment.getStatus()
        )) {

            throw new IllegalStateException(
                    "GPS tracking is available only after pickup and before delivery."
            );
        }
    }

    // ==========================================
    // SAVE SHIPMENT HISTORY
    // ==========================================

    private void recordHistory(
            Shipment shipment,
            String eventType,
            String description,
            String previousLocation,
            String updatedBy
    ) {

        ShipmentHistory history =
                new ShipmentHistory();

        history.setShipment(shipment);

        history.setEventType(eventType);

        history.setPreviousStatus(
                shipment.getStatus()
        );

        history.setNewStatus(
                shipment.getStatus()
        );

        history.setPreviousLocation(
                previousLocation
        );

        history.setCurrentLocation(
                shipment.getCurrentLocation()
        );

        history.setLatitude(
                shipment.getLatitude()
        );

        history.setLongitude(
                shipment.getLongitude()
        );

        history.setDescription(description);

        history.setUpdatedBy(updatedBy);

        history.setUpdatedAt(
                LocalDateTime.now()
        );

        historyRepo.save(history);

        // Notify customer after database commit

        webSocketService.notifyShipmentUpdate(
                shipment,
                eventType
        );
    }

    // ==========================================
    // FIND ASSIGNED SHIPMENT
    // ==========================================

    private Shipment findAssignedShipment(
            Long shipmentId,
            Long agentId
    ) {

        return shipRepo
                .findByIdAndDeliveryAgentId(
                        shipmentId,
                        agentId
                )
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "This shipment is not assigned to you."
                        )
                );
    }

    // ==========================================
    // GET AUTHENTICATED USER
    // ==========================================

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(
                        authentication.getName()
                )) {

            throw new AccessDeniedException(
                    "Authentication is required."
            );
        }

        return userRepo
                .findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Account not found."
                        )
                );
    }

    // ==========================================
    // VERIFY DELIVERY AGENT
    // ==========================================

    private User getCurrentDeliveryAgent() {

        User user = getCurrentUser();

        if (user.getRole() != Role.DELIVERY_AGENT) {

            throw new AccessDeniedException(
                    "Delivery agent access is required."
            );
        }

        return user;
    }
}