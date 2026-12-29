package com.example.trackx.Service;

import com.example.trackx.DTO.BookingDto;
import com.example.trackx.DTO.ShipDto;
import com.example.trackx.Entity.Shipment;
import com.example.trackx.Entity.ShipmentHistory;
import com.example.trackx.Entity.User;
import com.example.trackx.Repository.ShipRepo;
import com.example.trackx.Repository.ShipmentHistoryRepo;
import com.example.trackx.Repository.UserRepo;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.http.HttpStatus;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Service
public class ShipService {

    private static final Logger logger =
            LoggerFactory.getLogger(ShipService.class);

    // ==========================================
    // DEPENDENCIES
    // ==========================================

    private final ShipRepo shipRepo;
    private final UserRepo userRepo;
    private final ShipmentHistoryRepo historyRepo;
    private final ShipmentWebSocketService webSocketService;
    private final GeocodingService geocodingService;

    // ==========================================
    // SHIPMENT STATUS FLOW
    // ==========================================

    private static final List<String> STATUS_FLOW = List.of(
            "PENDING",
            "CONFIRMED",
            "PICKED_UP",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED"
    );

    // ==========================================
    // ALLOWED SORT FIELDS
    // ==========================================

    private static final Set<String> SORT_FIELDS = Set.of(
            "id",
            "customerName",
            "customerEmail",
            "destination",
            "status",
            "trackingNumber",
            "sourceLocation",
            "currentLocation",
            "shipmentDate",
            "expectedDeliveryDate",
            "actualDeliveryDate",
            "lastUpdated",
            "bookedAt",
            "pickedUpAt",
            "inTransitAt",
            "outForDeliveryAt",
            "deliveredAt",
            "locationUpdatedAt"
    );

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public ShipService(
            ShipRepo shipRepo,
            UserRepo userRepo,
            ShipmentHistoryRepo historyRepo,
            ShipmentWebSocketService webSocketService,
            GeocodingService geocodingService
    ) {

        this.shipRepo = shipRepo;
        this.userRepo = userRepo;
        this.historyRepo = historyRepo;
        this.webSocketService = webSocketService;
        this.geocodingService = geocodingService;
    }

    // ==========================================
    // ADMIN ADD SHIPMENT
    // ==========================================

    @Transactional
    public Shipment add(ShipDto dto) {

        requireAdmin();

        Shipment shipment = new Shipment();

        mapDetails(shipment, dto);

        shipment.setStatus("PENDING");

        shipment.setCurrentLocation(
                shipment.getSourceLocation()
        );

        shipment.setLatitude(
                shipment.getSourceLatitude()
        );

        shipment.setLongitude(
                shipment.getSourceLongitude()
        );

        shipment.setActualDeliveryDate(null);

        shipment.setBookedAt(LocalDateTime.now());

        shipment.setUpdatedBy(getCurrentEmail());

        if (shipment.getLatitude() != null &&
                shipment.getLongitude() != null) {

            shipment.setLocationUpdatedAt(
                    LocalDateTime.now()
            );
        }

        validateDates(shipment);

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                saved,
                null,
                null,
                "BOOKED",
                "Shipment created by administrator."
        );

        return saved;
    }

    // ==========================================
    // CUSTOMER BOOK SHIPMENT
    // ==========================================

    @Transactional
    public Shipment bookShipment(BookingDto dto) {

        String email = getCurrentEmail();

        User user = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"
                        )
                );

        Shipment shipment = new Shipment();

        // Customer information

        shipment.setCustomerName(user.getName());

        shipment.setCustomerEmail(user.getEmail());

        shipment.setCustomerPhone(
                dto.getCustomerPhone().trim()
        );

        // Pickup information

        shipment.setSourceLocation(
                dto.getSourceLocation().trim()
        );

        shipment.setPickupAddress(
                dto.getPickupAddress().trim()
        );

        // Receiver information

        shipment.setReceiverName(
                dto.getReceiverName().trim()
        );

        shipment.setReceiverPhone(
                dto.getReceiverPhone().trim()
        );

        shipment.setDestination(
                dto.getDestination().trim()
        );

        shipment.setDeliveryAddress(
                dto.getDeliveryAddress().trim()
        );

        // Package information

        shipment.setPackageType(
                dto.getPackageType().trim()
        );

        shipment.setPackageDescription(
                dto.getPackageDescription()
        );

        shipment.setPackageWeight(
                dto.getPackageWeight()
        );

        // Initial shipment information

        shipment.setStatus("PENDING");

        shipment.setCurrentLocation(
                shipment.getSourceLocation()
        );

        shipment.setShipmentDate(LocalDate.now());

        shipment.setBookedAt(LocalDateTime.now());

        shipment.setCourierPartner(null);

        shipment.setAutoProgressEnabled(true);
        shipment.setAutoProgressStartedAt(shipment.getBookedAt());
        shipment.setNextStatusUpdateAt(shipment.getBookedAt().plusMinutes(30));
        shipment.setExpectedDeliveryDate(shipment.getBookedAt().plusHours(48).toLocalDate());

        shipment.setActualDeliveryDate(null);

        shipment.setUpdatedBy(email);

        // Automatically generate source coordinates

        resolveSourceCoordinates(shipment);

        // Automatically generate destination coordinates

        resolveDestinationCoordinates(shipment);

        // Initial location represents the pickup location

        shipment.setLatitude(
                shipment.getSourceLatitude()
        );

        shipment.setLongitude(
                shipment.getSourceLongitude()
        );

        if (shipment.getLatitude() != null &&
                shipment.getLongitude() != null) {

            shipment.setLocationUpdatedAt(
                    LocalDateTime.now()
            );
        }

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                saved,
                null,
                null,
                "BOOKED",
                "Shipment successfully booked by customer."
        );

        return saved;
    }

    // ==========================================
    // GET ALL SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getAll() {

        if (isAdmin()) {

            return shipRepo.findAll();
        }

        return shipRepo.findByCustomerEmailIgnoreCase(
                getCurrentEmail()
        );
    }

    // ==========================================
    // GET SHIPMENT BY ID
    // ==========================================

    @Transactional(readOnly = true)
    public Shipment getById(Long id) {

        Shipment shipment = findShipment(id);

        checkAccess(shipment);

        return shipment;
    }

    // ==========================================
    // GET CUSTOMER SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getMyShipments() {

        return shipRepo.findByCustomerEmailIgnoreCase(
                getCurrentEmail()
        );
    }

    // ==========================================
    // TRACK SHIPMENT BY TRACKING NUMBER
    // ==========================================

    @Transactional(readOnly = true)
    public Shipment trackShipment(String trackingNumber) {

        if (trackingNumber == null ||
                trackingNumber.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tracking number is required"
            );
        }

        Shipment shipment = shipRepo
                .findByTrackingNumber(
                        trackingNumber.trim()
                                .toUpperCase(Locale.ROOT)
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Shipment not found"
                        )
                );

        checkAccess(shipment);

        return shipment;
    }

    // ==========================================
    // UPDATE COMPLETE SHIPMENT
    // ==========================================

    @Transactional
    public Shipment update(Long id, ShipDto dto) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        String previousStatus =
                normalizeStatus(shipment.getStatus());

        String previousLocation =
                shipment.getCurrentLocation();

        Double previousLatitude =
                shipment.getLatitude();

        Double previousLongitude =
                shipment.getLongitude();

        LocalDate previousExpectedDate =
                shipment.getExpectedDeliveryDate();

        LocalDate previousActualDate =
                shipment.getActualDeliveryDate();

        String newStatus =
                dto.getStatus() == null
                        ? previousStatus
                        : normalizeStatus(dto.getStatus());

        validateStatusTransition(
                previousStatus,
                newStatus
        );

        mapDetails(shipment, dto);

        shipment.setStatus(newStatus);

        shipment.setUpdatedBy(getCurrentEmail());

        LocalDateTime now = LocalDateTime.now();

        // Update status timestamps

        if (!previousStatus.equals(newStatus)) {
            stopAutomaticProgress(shipment);

            applyStatusTimestamp(
                    shipment,
                    newStatus,
                    now
            );
        }

        // Handle delivery information

        if ("DELIVERED".equals(newStatus)) {

            applyDeliveryInformation(shipment);

            if (dto.getActualDeliveryDate() != null) {

                shipment.setActualDeliveryDate(
                        dto.getActualDeliveryDate()
                );
            }

        } else {

            if (dto.getActualDeliveryDate() != null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Actual delivery date is allowed only for delivered shipments"
                );
            }

            shipment.setActualDeliveryDate(null);
        }

        // Check location changes

        boolean locationChanged =
                !Objects.equals(
                        previousLocation,
                        shipment.getCurrentLocation()
                )
                        || !Objects.equals(
                        previousLatitude,
                        shipment.getLatitude()
                )
                        || !Objects.equals(
                        previousLongitude,
                        shipment.getLongitude()
                );

        if (locationChanged) {

            shipment.setLocationUpdatedAt(now);
        }

        validateDates(shipment);

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        // Record status change

        if (!previousStatus.equals(newStatus)) {

            recordHistory(
                    saved,
                    previousStatus,
                    previousLocation,
                    "STATUS_UPDATED",
                    "Shipment status changed from "
                            + previousStatus
                            + " to "
                            + newStatus
            );
        }

        // Record location change

        if (locationChanged) {

            recordHistory(
                    saved,
                    previousStatus,
                    previousLocation,
                    "LOCATION_UPDATED",
                    "Shipment location updated to "
                            + saved.getCurrentLocation()
            );
        }

        // Record expected delivery date change

        if (!Objects.equals(
                previousExpectedDate,
                saved.getExpectedDeliveryDate()
        )) {

            recordHistory(
                    saved,
                    previousStatus,
                    previousLocation,
                    "EXPECTED_DELIVERY_UPDATED",
                    "Expected delivery date changed from "
                            + previousExpectedDate
                            + " to "
                            + saved.getExpectedDeliveryDate()
            );
        }

        // Record actual delivery date change

        if (!Objects.equals(
                previousActualDate,
                saved.getActualDeliveryDate()
        )) {

            recordHistory(
                    saved,
                    previousStatus,
                    previousLocation,
                    "ACTUAL_DELIVERY_UPDATED",
                    "Actual delivery date updated to "
                            + saved.getActualDeliveryDate()
            );
        }

        // Record general details update

        if (previousStatus.equals(newStatus)
                && !locationChanged
                && Objects.equals(
                previousExpectedDate,
                saved.getExpectedDeliveryDate()
        )
                && Objects.equals(
                previousActualDate,
                saved.getActualDeliveryDate()
        )) {

            recordHistory(
                    saved,
                    previousStatus,
                    previousLocation,
                    "DETAILS_UPDATED",
                    "Shipment details updated."
            );
        }

        return saved;
    }

    // ==========================================
    // UPDATE SHIPMENT STATUS
    // ==========================================

    @Transactional
    public Shipment updateStatus(Long id, String status) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        String previousStatus =
                normalizeStatus(shipment.getStatus());

        String previousLocation =
                shipment.getCurrentLocation();

        String newStatus =
                normalizeStatus(status);

        validateStatusTransition(
                previousStatus,
                newStatus
        );

        if (previousStatus.equals(newStatus)) {

            return shipment;
        }

        LocalDateTime now = LocalDateTime.now();

        shipment.setStatus(newStatus);
        stopAutomaticProgress(shipment);

        shipment.setUpdatedBy(getCurrentEmail());

        applyStatusTimestamp(
                shipment,
                newStatus,
                now
        );

        if ("DELIVERED".equals(newStatus)) {

            applyDeliveryInformation(shipment);

            shipment.setLocationUpdatedAt(now);
        }

        validateDates(shipment);

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                saved,
                previousStatus,
                previousLocation,
                "STATUS_UPDATED",
                "Shipment status changed from "
                        + previousStatus
                        + " to "
                        + newStatus
        );

        return saved;
    }

    // ==========================================
    // AUTOMATIC LOCATION UPDATE
    // ==========================================

    @Transactional
    public Shipment updateLocation(
            Long id,
            String currentLocation
    ) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        ensureNotDelivered(shipment);

        if (currentLocation == null ||
                currentLocation.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current location is required"
            );
        }

        String previousLocation =
                shipment.getCurrentLocation();

        String newLocation =
                currentLocation.trim();

        boolean locationChanged =
                !Objects.equals(
                        previousLocation,
                        newLocation
                );

        if (!locationChanged
                && shipment.getLatitude() != null
                && shipment.getLongitude() != null) {

            return shipment;
        }

        shipment.setCurrentLocation(newLocation);

        // Automatically resolve coordinates

        resolveCurrentCoordinates(shipment);

        shipment.setLocationUpdatedAt(
                LocalDateTime.now()
        );

        shipment.setUpdatedBy(getCurrentEmail());

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        String description =
                saved.getLatitude() != null
                        && saved.getLongitude() != null

                        ? "Shipment location updated to "
                        + saved.getCurrentLocation()

                        : "Shipment location updated to "
                        + saved.getCurrentLocation()
                        + ". Map coordinates unavailable.";

        recordHistory(
                saved,
                saved.getStatus(),
                previousLocation,
                "LOCATION_UPDATED",
                description
        );

        return saved;
    }

    // ==========================================
    // LIVE GPS LOCATION UPDATE
    // ==========================================

    @Transactional
    public Shipment updateLiveLocation(
            Long id,
            Double latitude,
            Double longitude,
            String currentLocation,
            String remarks
    ) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        ensureNotDelivered(shipment);

        if (latitude == null ||
                longitude == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude and longitude are required"
            );
        }

        validateCoordinates(latitude, longitude);

        if (remarks != null &&
                remarks.length() > 1000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tracking remarks cannot exceed 1000 characters"
            );
        }

        String previousLocation =
                shipment.getCurrentLocation();

        shipment.setLatitude(latitude);

        shipment.setLongitude(longitude);

        if (currentLocation != null &&
                !currentLocation.isBlank()) {

            shipment.setCurrentLocation(
                    currentLocation.trim()
            );

        } else {

            shipment.setCurrentLocation(
                    "GPS location reported"
            );
        }

        if (remarks != null) {

            shipment.setTrackingRemarks(
                    remarks.trim()
            );
        }

        shipment.setLocationUpdatedAt(
                LocalDateTime.now()
        );

        shipment.setUpdatedBy(getCurrentEmail());

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                saved,
                saved.getStatus(),
                previousLocation,
                "GPS_UPDATED",
                "GPS coordinates updated."
        );

        return saved;
    }

    // ==========================================
    // UPDATE ACTUAL DELIVERY DATE
    // ==========================================

    @Transactional
    public Shipment updateActualDeliveryDate(
            Long id,
            LocalDate actualDeliveryDate
    ) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        if (!"DELIVERED".equals(
                normalizeStatus(shipment.getStatus())
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Shipment must be delivered first"
            );
        }

        if (actualDeliveryDate == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Actual delivery date is required"
            );
        }

        LocalDate previousDate =
                shipment.getActualDeliveryDate();

        if (Objects.equals(
                previousDate,
                actualDeliveryDate
        )) {

            return shipment;
        }

        shipment.setActualDeliveryDate(
                actualDeliveryDate
        );

        shipment.setUpdatedBy(getCurrentEmail());

        validateDates(shipment);

        Shipment saved =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                saved,
                saved.getStatus(),
                saved.getCurrentLocation(),
                "ACTUAL_DELIVERY_UPDATED",
                "Actual delivery date corrected from "
                        + previousDate
                        + " to "
                        + actualDeliveryDate
        );

        return saved;
    }

    // ==========================================
    // GET SHIPMENT HISTORY BY ID
    // ==========================================

    @Transactional(readOnly = true)
    public List<ShipmentHistory> getShipmentHistory(
            Long id
    ) {

        Shipment shipment = findShipment(id);

        checkAccess(shipment);

        return historyRepo
                .findByShipment_IdOrderByUpdatedAtDescIdDesc(
                        id
                );
    }

    // ==========================================
    // GET HISTORY BY TRACKING NUMBER
    // ==========================================

    @Transactional(readOnly = true)
    public List<ShipmentHistory> getTrackingHistory(
            String trackingNumber
    ) {

        Shipment shipment =
                trackShipment(trackingNumber);

        return historyRepo
                .findByShipment_IdOrderByUpdatedAtDescIdDesc(
                        shipment.getId()
                );
    }

    // ==========================================
    // DELETE SHIPMENT
    // ==========================================

    @Transactional
    public void delete(Long id) {

        requireAdmin();

        Shipment shipment = findShipment(id);

        historyRepo.deleteByShipment_Id(id);

        historyRepo.flush();

        shipRepo.delete(shipment);

        webSocketService.notifyShipmentUpdate(
                shipment,
                "DELETED"
        );
    }

    // ==========================================
    // PAGINATION, SEARCH, FILTER AND SORT
    // ==========================================

    @Transactional(readOnly = true)
    public Page<Shipment> getPaginatedShipments(
            int page,
            int size,
            String search,
            String status,
            String sortBy,
            String direction
    ) {

        if (page < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page number cannot be negative"
            );
        }

        if (size < 1 || size > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be between 1 and 100"
            );
        }

        if (sortBy == null ||
                !SORT_FIELDS.contains(sortBy)) {

            sortBy = "id";
        }

        String searchValue =
                search == null
                        ? ""
                        : search.trim();

        String statusValue =
                status == null || status.isBlank()
                        ? "ALL"
                        : normalizeStatus(status);

        if (!"ALL".equals(statusValue)
                && !STATUS_FLOW.contains(statusValue)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid shipment status"
            );
        }

        Sort.Direction sortDirection =
                "asc".equalsIgnoreCase(direction)
                        ? Sort.Direction.ASC
                        : Sort.Direction.DESC;

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(sortDirection, sortBy)
        );

        if (isAdmin()) {

            return shipRepo.searchShipments(
                    searchValue,
                    statusValue,
                    pageable
            );
        }

        return shipRepo.searchMyShipments(
                getCurrentEmail(),
                searchValue,
                statusValue,
                pageable
        );
    }

    // ==========================================
    // MAP DTO TO SHIPMENT
    // ==========================================

    private void mapDetails(
            Shipment shipment,
            ShipDto dto
    ) {

        String previousLocation =
                shipment.getCurrentLocation();

        String previousSource =
                shipment.getSourceLocation();

        String previousDestination =
                shipment.getDestination();

        String previousDeliveryAddress =
                shipment.getDeliveryAddress();

        // Customer information

        shipment.setCustomerName(
                dto.getCustomerName().trim()
        );

        shipment.setCustomerEmail(
                dto.getCustomerEmail().trim()
        );

        // Location information

        shipment.setSourceLocation(
                dto.getSourceLocation().trim()
        );

        shipment.setDestination(
                dto.getDestination().trim()
        );

        shipment.setDeliveryAddress(
                dto.getDeliveryAddress().trim()
        );

        if (dto.getCurrentLocation() != null &&
                !dto.getCurrentLocation().isBlank()) {

            shipment.setCurrentLocation(
                    dto.getCurrentLocation().trim()
            );

        } else if (
                shipment.getCurrentLocation() == null
        ) {

            shipment.setCurrentLocation(
                    shipment.getSourceLocation()
            );
        }

        // Courier information

        shipment.setCourierPartner(
                dto.getCourierPartner()
        );

        shipment.setPackageWeight(
                dto.getPackageWeight()
        );

        // Shipment dates

        if (dto.getShipmentDate() != null) {

            shipment.setShipmentDate(
                    dto.getShipmentDate()
            );

        } else if (
                shipment.getShipmentDate() == null
        ) {

            shipment.setShipmentDate(
                    LocalDate.now()
            );
        }

        shipment.setExpectedDeliveryDate(
                dto.getExpectedDeliveryDate()
        );

        // Tracking remarks

        if (dto.getTrackingRemarks() != null) {

            shipment.setTrackingRemarks(
                    dto.getTrackingRemarks().trim()
            );
        }

        // Validate optional manual coordinates

        validateCoordinates(
                dto.getLatitude(),
                dto.getLongitude()
        );

        validateCoordinates(
                dto.getSourceLatitude(),
                dto.getSourceLongitude()
        );

        validateCoordinates(
                dto.getDestinationLatitude(),
                dto.getDestinationLongitude()
        );

        boolean sourceChanged =
                !Objects.equals(
                        previousSource,
                        shipment.getSourceLocation()
                );

        boolean destinationChanged =
                !Objects.equals(
                        previousDestination,
                        shipment.getDestination()
                )
                        || !Objects.equals(
                        previousDeliveryAddress,
                        shipment.getDeliveryAddress()
                );

        boolean currentLocationChanged =
                !Objects.equals(
                        previousLocation,
                        shipment.getCurrentLocation()
                );

        // ======================================
        // AUTOMATIC SOURCE COORDINATES
        // ======================================

        if (sourceChanged) {

            resolveSourceCoordinates(shipment);

        } else if (dto.getSourceLatitude() != null) {

            shipment.setSourceLatitude(
                    dto.getSourceLatitude()
            );

            shipment.setSourceLongitude(
                    dto.getSourceLongitude()
            );

        } else if (
                shipment.getSourceLatitude() == null
                        || shipment.getSourceLongitude() == null
        ) {

            resolveSourceCoordinates(shipment);
        }

        // ======================================
        // AUTOMATIC DESTINATION COORDINATES
        // ======================================

        if (destinationChanged) {

            resolveDestinationCoordinates(shipment);

        } else if (
                dto.getDestinationLatitude() != null
        ) {

            shipment.setDestinationLatitude(
                    dto.getDestinationLatitude()
            );

            shipment.setDestinationLongitude(
                    dto.getDestinationLongitude()
            );

        } else if (
                shipment.getDestinationLatitude() == null
                        || shipment.getDestinationLongitude() == null
        ) {

            resolveDestinationCoordinates(shipment);
        }

        // ======================================
        // AUTOMATIC CURRENT COORDINATES
        // ======================================

        if (currentLocationChanged) {

            resolveCurrentCoordinates(shipment);

        } else if (dto.getLatitude() != null) {

            shipment.setLatitude(
                    dto.getLatitude()
            );

            shipment.setLongitude(
                    dto.getLongitude()
            );

        } else if (
                shipment.getLatitude() == null
                        || shipment.getLongitude() == null
        ) {

            resolveCurrentCoordinates(shipment);
        }
    }

    // ==========================================
    // AUTOMATIC GEOCODING HELPER
    // ==========================================

    private GeocodingService.Coordinates safeGeocode(
            String location
    ) {

        if (location == null || location.isBlank()) {

            return null;
        }

        try {

            GeocodingService.Coordinates coordinates =
                    geocodingService.getCoordinates(
                            location.trim()
                    );

            if (coordinates != null) {

                validateCoordinates(
                        coordinates.latitude(),
                        coordinates.longitude()
                );
            }

            return coordinates;

        } catch (RuntimeException exception) {

            // Do not block booking if geocoding fails.

            logger.warn(
                    "Geocoding failed: {}",
                    exception.getClass().getSimpleName()
            );

            return null;
        }
    }

    // ==========================================
    // AUTOMATIC SOURCE COORDINATES
    // ==========================================

    private void resolveSourceCoordinates(
            Shipment shipment
    ) {

        GeocodingService.Coordinates coordinates =
                safeGeocode(
                        shipment.getSourceLocation()
                );

        if (coordinates != null) {

            shipment.setSourceLatitude(
                    coordinates.latitude()
            );

            shipment.setSourceLongitude(
                    coordinates.longitude()
            );

        } else {

            shipment.setSourceLatitude(null);

            shipment.setSourceLongitude(null);
        }
    }

    // ==========================================
    // AUTOMATIC DESTINATION COORDINATES
    // ==========================================

    private void resolveDestinationCoordinates(
            Shipment shipment
    ) {

        GeocodingService.Coordinates coordinates =
                safeGeocode(
                        shipment.getDestination()
                );

        if (coordinates != null) {

            shipment.setDestinationLatitude(
                    coordinates.latitude()
            );

            shipment.setDestinationLongitude(
                    coordinates.longitude()
            );

        } else {

            shipment.setDestinationLatitude(null);

            shipment.setDestinationLongitude(null);
        }
    }

    // ==========================================
    // AUTOMATIC CURRENT LOCATION COORDINATES
    // ==========================================

    private void resolveCurrentCoordinates(
            Shipment shipment
    ) {

        String location =
                shipment.getCurrentLocation();

        if (location == null || location.isBlank()) {

            shipment.setLatitude(null);
            shipment.setLongitude(null);

            return;
        }

        // Reuse source coordinates when possible

        if (location.equalsIgnoreCase(
                shipment.getSourceLocation()
        )
                && shipment.getSourceLatitude() != null
                && shipment.getSourceLongitude() != null) {

            shipment.setLatitude(
                    shipment.getSourceLatitude()
            );

            shipment.setLongitude(
                    shipment.getSourceLongitude()
            );

            return;
        }

        // Reuse destination coordinates when possible

        if (location.equalsIgnoreCase(
                shipment.getDestination()
        )
                && shipment.getDestinationLatitude() != null
                && shipment.getDestinationLongitude() != null) {

            shipment.setLatitude(
                    shipment.getDestinationLatitude()
            );

            shipment.setLongitude(
                    shipment.getDestinationLongitude()
            );

            return;
        }

        // Otherwise automatically search location

        GeocodingService.Coordinates coordinates =
                safeGeocode(location);

        if (coordinates != null) {

            shipment.setLatitude(
                    coordinates.latitude()
            );

            shipment.setLongitude(
                    coordinates.longitude()
            );

        } else {

            // Remove stale coordinates.

            shipment.setLatitude(null);

            shipment.setLongitude(null);
        }
    }

    // ==========================================
    // AUTOMATIC STATUS TIMESTAMPS
    // ==========================================

    private void applyStatusTimestamp(
            Shipment shipment,
            String status,
            LocalDateTime now
    ) {

        switch (status) {

            case "PENDING" -> {

                if (shipment.getBookedAt() == null) {

                    shipment.setBookedAt(now);
                }
            }

            case "CONFIRMED" -> {
                if (shipment.getConfirmedAt() == null) {
                    shipment.setConfirmedAt(now);
                }
            }

            case "PICKED_UP" -> {

                if (shipment.getPickedUpAt() == null) {

                    shipment.setPickedUpAt(now);
                }
            }

            case "IN_TRANSIT" -> {

                if (shipment.getInTransitAt() == null) {

                    shipment.setInTransitAt(now);
                }
            }

            case "OUT_FOR_DELIVERY" -> {

                if (shipment.getOutForDeliveryAt() == null) {

                    shipment.setOutForDeliveryAt(now);
                }
            }

            case "DELIVERED" -> {

                if (shipment.getDeliveredAt() == null) {

                    shipment.setDeliveredAt(now);
                }

                if (shipment.getActualDeliveryDate() == null) {

                    shipment.setActualDeliveryDate(
                            now.toLocalDate()
                    );
                }
            }

            default -> {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid shipment status"
                );
            }
        }
    }

    // ==========================================
    // AUTOMATIC DELIVERY INFORMATION
    // ==========================================

    private void applyDeliveryInformation(
            Shipment shipment
    ) {

        if (shipment.getDestinationLatitude() == null
                || shipment.getDestinationLongitude() == null) {

            resolveDestinationCoordinates(shipment);
        }

        shipment.setCurrentLocation(
                shipment.getDestination()
        );

        shipment.setLatitude(
                shipment.getDestinationLatitude()
        );

        shipment.setLongitude(
                shipment.getDestinationLongitude()
        );

        if (shipment.getActualDeliveryDate() == null) {

            shipment.setActualDeliveryDate(
                    LocalDate.now()
            );
        }
    }

    // ==========================================
    // RECORD HISTORY AND WEBSOCKET NOTIFICATION
    // ==========================================

    private void recordHistory(
            Shipment shipment,
            String previousStatus,
            String previousLocation,
            String eventType,
            String description
    ) {

        recordHistory(shipment, previousStatus, previousLocation,
                eventType, description, getCurrentEmail());
    }

    private void recordHistory(Shipment shipment, String previousStatus,
                               String previousLocation, String eventType,
                               String description, String actor) {
        ShipmentHistory history = new ShipmentHistory();

        history.setShipment(shipment);

        history.setPreviousStatus(previousStatus);

        history.setNewStatus(
                shipment.getStatus()
        );

        history.setEventType(eventType);

        history.setPreviousLocation(previousLocation);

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

        history.setUpdatedBy(actor);

        history.setUpdatedAt(LocalDateTime.now());

        historyRepo.save(history);

        org.springframework.transaction.support.TransactionSynchronizationManager
                .registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        try {
                            webSocketService.notifyShipmentUpdate(shipment, eventType);
                        } catch (RuntimeException ex) {
                            logger.warn("Shipment notification failed", ex);
                        }
                    }
                });
    }

    // ==========================================
    // VALIDATE SHIPMENT DATES
    // ==========================================

    private void validateDates(Shipment shipment) {

        LocalDate shipmentDate =
                shipment.getShipmentDate();

        LocalDate expectedDate =
                shipment.getExpectedDeliveryDate();

        LocalDate actualDate =
                shipment.getActualDeliveryDate();

        if (shipmentDate != null
                && expectedDate != null
                && expectedDate.isBefore(shipmentDate)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expected delivery date cannot be before shipment date"
            );
        }

        if (actualDate != null) {

            if (actualDate.isAfter(LocalDate.now())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Actual delivery date cannot be in the future"
                );
            }

            if (shipmentDate != null
                    && actualDate.isBefore(shipmentDate)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Actual delivery date cannot be before shipment date"
                );
            }

            if (!"DELIVERED".equals(
                    normalizeStatus(shipment.getStatus())
            )) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Actual delivery date requires delivered status"
                );
            }
        }
    }

    // ==========================================
    // VALIDATE GPS COORDINATES
    // ==========================================

    private void validateCoordinates(
            Double latitude,
            Double longitude
    ) {

        if (latitude == null &&
                longitude == null) {

            return;
        }

        if (latitude == null ||
                longitude == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude and longitude must be provided together"
            );
        }

        if (!Double.isFinite(latitude)
                || latitude < -90
                || latitude > 90) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude must be between -90 and 90"
            );
        }

        if (!Double.isFinite(longitude)
                || longitude < -180
                || longitude > 180) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Longitude must be between -180 and 180"
            );
        }
    }

    // ==========================================
    // VALIDATE STATUS TRANSITION
    // ==========================================

    private void validateStatusTransition(
            String currentStatus,
            String newStatus
    ) {

        int currentIndex =
                STATUS_FLOW.indexOf(currentStatus);

        int newIndex =
                STATUS_FLOW.indexOf(newStatus);

        if (currentIndex == -1 ||
                newIndex == -1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid shipment status"
            );
        }

        if (newIndex == currentIndex) {

            return;
        }

        if ("PENDING".equals(currentStatus) && "PICKED_UP".equals(newStatus)) {
            return;
        }

        if (newIndex != currentIndex + 1) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid status transition from "
                            + currentStatus
                            + " to "
                            + newStatus
            );
        }
    }

    // ==========================================
    // PREVENT LOCATION UPDATES AFTER DELIVERY
    // ==========================================

    private void ensureNotDelivered(
            Shipment shipment
    ) {

        if ("DELIVERED".equals(
                normalizeStatus(shipment.getStatus())
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Delivered shipment location cannot be changed"
            );
        }
    }

    // ==========================================
    // NORMALIZE SHIPMENT STATUS
    // ==========================================

    private String normalizeStatus(String status) {

        if (status == null ||
                status.isBlank()) {

            return "PENDING";
        }

        return status.trim()
                .toUpperCase(Locale.ROOT)
                .replace(" ", "_")
                .replace("-", "_");
    }

    // ==========================================
    // FIND SHIPMENT BY ID
    // ==========================================

    private Shipment findShipment(Long id) {

        return shipRepo.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Shipment not found with ID: " + id
                        )
                );
    }

    // ==========================================
    // GET CURRENT LOGGED-IN USER EMAIL
    // ==========================================

    private String getCurrentEmail() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                authentication.getName()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return authentication.getName();
    }

    // ==========================================
    // CHECK ADMIN ROLE
    // ==========================================

    private boolean isAdmin() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority()
                                .equals("ROLE_ADMIN")
                );
    }

    // ==========================================
    // REQUIRE ADMIN PERMISSION
    // ==========================================

    private void requireAdmin() {

        if (!isAdmin()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator permission required"
            );
        }
    }

    // ==========================================
    // SHIPMENT OWNERSHIP VALIDATION
    // ==========================================

    private void checkAccess(Shipment shipment) {

        if (isAdmin()) {

            return;
        }

        String email = getCurrentEmail();

        if (shipment.getCustomerEmail() == null
                || !shipment.getCustomerEmail()
                .equalsIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access this shipment"
            );
        }
    }

    private void stopAutomaticProgress(Shipment shipment) {
        shipment.setAutoProgressEnabled(false);
        shipment.setNextStatusUpdateAt(null);
    }

    // Called only by the internal scheduler, not by a public endpoint.
    @Transactional
    public void progressAutomaticShipment(Long id) {
        Shipment shipment = shipRepo.findById(id).orElse(null);
        LocalDateTime now = LocalDateTime.now();
        if (shipment == null || !Boolean.TRUE.equals(shipment.getAutoProgressEnabled())
                || shipment.getAutoProgressStartedAt() == null
                || shipment.getNextStatusUpdateAt() == null
                || shipment.getNextStatusUpdateAt().isAfter(now)) {
            return;
        }
        // Real agent/GPS activity takes precedence over simulation.
        if (shipment.getDeliveryAgentId() != null || Boolean.TRUE.equals(shipment.getLiveTrackingActive())) {
            stopAutomaticProgress(shipment);
            return;
        }
        String previous = normalizeStatus(shipment.getStatus());
        String previousLocation = shipment.getCurrentLocation();
        LocalDateTime start = shipment.getAutoProgressStartedAt();
        LocalDateTime stageTime = shipment.getNextStatusUpdateAt();
        String next;
        switch (previous) {
            case "PENDING" -> { next = "CONFIRMED"; shipment.setNextStatusUpdateAt(start.plusHours(2)); }
            case "CONFIRMED" -> { next = "PICKED_UP"; shipment.setNextStatusUpdateAt(start.plusHours(6)); }
            case "PICKED_UP" -> { next = "IN_TRANSIT"; shipment.setNextStatusUpdateAt(start.plusHours(24)); }
            case "IN_TRANSIT" -> { next = "OUT_FOR_DELIVERY"; shipment.setNextStatusUpdateAt(start.plusHours(48)); }
            case "OUT_FOR_DELIVERY" -> { next = "DELIVERED"; stopAutomaticProgress(shipment); }
            default -> { stopAutomaticProgress(shipment); return; }
        }
        shipment.setStatus(next);
        applyStatusTimestamp(shipment, next, stageTime);
        shipment.setUpdatedBy("SYSTEM");
        shipment.setTrackingRemarks("Simulated status: " + next);
        if ("DELIVERED".equals(next)) {
            applyDeliveryInformation(shipment);
            shipment.setLocationUpdatedAt(now);
        }
        validateDates(shipment);
        Shipment saved = shipRepo.saveAndFlush(shipment);
        recordHistory(saved, previous, previousLocation, "STATUS_UPDATED",
                "Simulated automatic status changed from " + previous + " to " + next, "SYSTEM");
    }
}
