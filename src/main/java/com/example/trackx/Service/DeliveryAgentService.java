package com.example.trackx.Service;

import com.example.trackx.DTO.CreateDeliveryAgentDto;
import com.example.trackx.DTO.DeliveryAgentResponseDto;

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
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class DeliveryAgentService {

    private final UserRepo userRepo;

    private final ShipRepo shipRepo;

    private final ShipmentHistoryRepo historyRepo;

    private final PasswordEncoder passwordEncoder;

    private final ShipmentWebSocketService webSocketService;

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public DeliveryAgentService(
            UserRepo userRepo,
            ShipRepo shipRepo,
            ShipmentHistoryRepo historyRepo,
            PasswordEncoder passwordEncoder,
            ShipmentWebSocketService webSocketService
    ) {

        this.userRepo = userRepo;

        this.shipRepo = shipRepo;

        this.historyRepo = historyRepo;

        this.passwordEncoder = passwordEncoder;

        this.webSocketService = webSocketService;
    }

    // ==========================================
    // CREATE DELIVERY AGENT
    // ==========================================

    @Transactional
    public DeliveryAgentResponseDto createDeliveryAgent(
            CreateDeliveryAgentDto dto
    ) {

        requireAdmin();

        String name = dto.getName().trim();

        String email = dto.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepo.existsByEmail(email)) {

            throw new IllegalArgumentException(
                    "An account with this email already exists."
            );
        }

        User agent = new User();

        agent.setName(name);

        agent.setEmail(email);

        agent.setPassword(
                passwordEncoder.encode(dto.getPassword())
        );

        agent.setRole(Role.DELIVERY_AGENT);

        User savedAgent = userRepo.saveAndFlush(agent);

        return mapToResponse(savedAgent);
    }

    // ==========================================
    // GET ALL DELIVERY AGENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<DeliveryAgentResponseDto> getAllDeliveryAgents() {

        requireAdmin();

        return userRepo
                .findByRoleOrderByNameAsc(Role.DELIVERY_AGENT)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // ==========================================
    // GET DELIVERY AGENT BY ID
    // ==========================================

    @Transactional(readOnly = true)
    public DeliveryAgentResponseDto getDeliveryAgentById(
            Long agentId
    ) {

        requireAdmin();

        User agent = findDeliveryAgent(agentId);

        return mapToResponse(agent);
    }

    // ==========================================
    // GET LOGGED-IN AGENT PROFILE
    // ==========================================

    @Transactional(readOnly = true)
    public DeliveryAgentResponseDto getMyProfile() {

        User agent = getCurrentDeliveryAgent();

        return mapToResponse(agent);
    }

    // ==========================================
    // ASSIGN DELIVERY AGENT
    // ==========================================

    @Transactional
    public Shipment assignDeliveryAgent(
            Long shipmentId,
            Long agentId
    ) {

        requireAdmin();

        Shipment shipment = findShipment(shipmentId);

        User agent = findDeliveryAgent(agentId);

        if ("DELIVERED".equalsIgnoreCase(
                shipment.getStatus()
        )) {

            throw new IllegalArgumentException(
                    "Cannot assign an agent to a delivered shipment."
            );
        }

        if (agentId.equals(
                shipment.getDeliveryAgentId()
        )) {

            return shipment;
        }

        String previousAgentName =
                shipment.getDeliveryAgentName();

        Long previousAgentId =
                shipment.getDeliveryAgentId();

        // Stop tracking before changing the agent

        stopTrackingInformation(shipment);

        shipment.setDeliveryAgentId(agent.getId());

        shipment.setDeliveryAgentName(agent.getName());

        shipment.setDeliveryAgentEmail(agent.getEmail());

        shipment.setAgentAssignedAt(LocalDateTime.now());

        shipment.setUpdatedBy(getCurrentEmail());

        Shipment savedShipment =
                shipRepo.saveAndFlush(shipment);

        String description;

        if (previousAgentId == null) {

            description =
                    "Delivery agent assigned: "
                            + agent.getName();

        } else {

            description =
                    "Delivery agent changed from "
                            + previousAgentName
                            + " to "
                            + agent.getName();
        }

        recordHistory(
                savedShipment,
                previousAgentId == null
                        ? "AGENT_ASSIGNED"
                        : "AGENT_REASSIGNED",
                description
        );

        return savedShipment;
    }

    // ==========================================
    // REMOVE DELIVERY AGENT ASSIGNMENT
    // ==========================================

    @Transactional
    public Shipment unassignDeliveryAgent(
            Long shipmentId
    ) {

        requireAdmin();

        Shipment shipment = findShipment(shipmentId);

        if ("DELIVERED".equalsIgnoreCase(
                shipment.getStatus()
        )) {

            throw new IllegalArgumentException(
                    "Cannot remove the agent from a delivered shipment."
            );
        }

        if (shipment.getDeliveryAgentId() == null) {

            return shipment;
        }

        String previousAgentName =
                shipment.getDeliveryAgentName();

        stopTrackingInformation(shipment);

        shipment.setDeliveryAgentId(null);

        shipment.setDeliveryAgentName(null);

        shipment.setDeliveryAgentEmail(null);

        shipment.setAgentAssignedAt(null);

        shipment.setUpdatedBy(getCurrentEmail());

        Shipment savedShipment =
                shipRepo.saveAndFlush(shipment);

        recordHistory(
                savedShipment,
                "AGENT_UNASSIGNED",
                "Delivery agent removed: "
                        + previousAgentName
        );

        return savedShipment;
    }

    // ==========================================
    // GET ALL ASSIGNED SHIPMENTS (ADMIN)
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getAssignedShipments(
            Long agentId
    ) {

        requireAdmin();

        findDeliveryAgent(agentId);

        return shipRepo.findByDeliveryAgentId(agentId);
    }

    // ==========================================
    // GET MY ASSIGNED SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getMyAssignedShipments() {

        User agent = getCurrentDeliveryAgent();

        return shipRepo.findByDeliveryAgentId(
                agent.getId()
        );
    }

    // ==========================================
    // GET MY ACTIVE SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getMyActiveShipments() {

        User agent = getCurrentDeliveryAgent();

        return shipRepo.findByDeliveryAgentIdAndStatusNot(
                agent.getId(),
                "DELIVERED"
        );
    }

    // ==========================================
    // GET MY DELIVERED SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getMyDeliveredShipments() {

        User agent = getCurrentDeliveryAgent();

        return shipRepo.findByDeliveryAgentIdAndStatus(
                agent.getId(),
                "DELIVERED"
        );
    }

    // ==========================================
    // GET MY ACTIVELY TRACKED SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getMyLiveTrackingShipments() {

        User agent = getCurrentDeliveryAgent();

        return shipRepo
                .findByDeliveryAgentIdAndLiveTrackingActiveTrue(
                        agent.getId()
                );
    }

    // ==========================================
    // GET UNASSIGNED SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<Shipment> getUnassignedShipments() {

        requireAdmin();

        return shipRepo
                .findByDeliveryAgentIdIsNullAndStatusNot(
                        "DELIVERED"
                );
    }

    // ==========================================
    // GET SINGLE ASSIGNED SHIPMENT
    // ==========================================

    @Transactional(readOnly = true)
    public Shipment getMyAssignedShipment(
            Long shipmentId
    ) {

        User agent = getCurrentDeliveryAgent();

        return shipRepo.findByIdAndDeliveryAgentId(
                        shipmentId,
                        agent.getId()
                )
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "This shipment is not assigned to you."
                        )
                );
    }

    // ==========================================
    // SEARCH AND PAGINATE ASSIGNED SHIPMENTS
    // ==========================================

    @Transactional(readOnly = true)
    public Page<Shipment> getMyPaginatedShipments(
            int page,
            int size,
            String search,
            String status,
            String sortBy,
            String direction
    ) {

        User agent = getCurrentDeliveryAgent();

        if (page < 0) {

            throw new IllegalArgumentException(
                    "Page number cannot be negative."
            );
        }

        if (size < 1 || size > 100) {

            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100."
            );
        }

        List<String> allowedSortFields = List.of(
                "id",
                "trackingNumber",
                "customerName",
                "receiverName",
                "destination",
                "sourceLocation",
                "currentLocation",
                "status",
                "shipmentDate",
                "expectedDeliveryDate",
                "actualDeliveryDate",
                "lastUpdated",
                "agentAssignedAt",
                "lastGpsUpdateAt"
        );

        if (sortBy == null ||
                !allowedSortFields.contains(sortBy)) {

            sortBy = "id";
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

        String normalizedSearch =
                search == null ? "" : search.trim();

        String normalizedStatus =
                status == null || status.isBlank()
                        ? "ALL"
                        : status.trim()
                        .toUpperCase(Locale.ROOT);

        List<String> allowedStatuses = List.of(
                "ALL",
                "PENDING",
                "PICKED_UP",
                "IN_TRANSIT",
                "OUT_FOR_DELIVERY",
                "DELIVERED"
        );

        if (!allowedStatuses.contains(normalizedStatus)) {

            throw new IllegalArgumentException(
                    "Invalid shipment status."
            );
        }

        return shipRepo.searchAssignedShipments(
                agent.getId(),
                normalizedSearch,
                normalizedStatus,
                pageable
        );
    }

    // ==========================================
    // MAP AGENT TO RESPONSE DTO
    // ==========================================

    private DeliveryAgentResponseDto mapToResponse(
            User agent
    ) {

        Long agentId = agent.getId();

        return new DeliveryAgentResponseDto(

                agentId,

                agent.getName(),

                agent.getEmail(),

                agent.getRole(),

                shipRepo.countByDeliveryAgentId(
                        agentId
                ),

                shipRepo.countByDeliveryAgentIdAndStatus(
                        agentId,
                        "PENDING"
                ),

                shipRepo.countByDeliveryAgentIdAndStatus(
                        agentId,
                        "PICKED_UP"
                ),

                shipRepo.countByDeliveryAgentIdAndStatus(
                        agentId,
                        "IN_TRANSIT"
                ),

                shipRepo.countByDeliveryAgentIdAndStatus(
                        agentId,
                        "OUT_FOR_DELIVERY"
                ),

                shipRepo.countByDeliveryAgentIdAndStatus(
                        agentId,
                        "DELIVERED"
                ),

                shipRepo
                        .countByDeliveryAgentIdAndLiveTrackingActiveTrue(
                                agentId
                        )
        );
    }

    // ==========================================
    // STOP TRACKING ON REASSIGNMENT
    // ==========================================

    private void stopTrackingInformation(
            Shipment shipment
    ) {

        if (Boolean.TRUE.equals(
                shipment.getLiveTrackingActive()
        )) {

            shipment.setTrackingStoppedAt(
                    LocalDateTime.now()
            );
        }

        shipment.setLiveTrackingActive(false);

        shipment.setVehicleSpeed(null);

        shipment.setGpsAccuracy(null);

        shipment.setHeading(null);

        shipment.setRemainingDistance(null);

        shipment.setEstimatedTravelTime(null);

        shipment.setEstimatedArrivalTime(null);
    }

    // ==========================================
    // RECORD SHIPMENT HISTORY
    // ==========================================

    private void recordHistory(
            Shipment shipment,
            String eventType,
            String description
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
                shipment.getCurrentLocation()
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

        history.setUpdatedBy(getCurrentEmail());

        history.setUpdatedAt(LocalDateTime.now());

        historyRepo.save(history);

        webSocketService.notifyShipmentUpdate(
                shipment,
                eventType
        );
    }

    // ==========================================
    // FIND DELIVERY AGENT
    // ==========================================

    private User findDeliveryAgent(Long agentId) {

        if (agentId == null || agentId <= 0) {

            throw new IllegalArgumentException(
                    "Invalid delivery agent ID."
            );
        }

        return userRepo.findByIdAndRole(
                        agentId,
                        Role.DELIVERY_AGENT
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Delivery agent not found."
                        )
                );
    }

    // ==========================================
    // FIND SHIPMENT
    // ==========================================

    private Shipment findShipment(Long shipmentId) {

        return shipRepo.findById(shipmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Shipment not found."
                        )
                );
    }

    // ==========================================
    // GET AUTHENTICATED EMAIL
    // ==========================================

    private String getCurrentEmail() {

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

        return authentication.getName();
    }

    // ==========================================
    // VERIFY ADMIN ROLE
    // ==========================================

    private void requireAdmin() {

        String email = getCurrentEmail();

        User user = userRepo.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Account not found."
                        )
                );

        if (user.getRole() != Role.ADMIN) {

            throw new AccessDeniedException(
                    "Only administrators can perform this operation."
            );
        }
    }

    // ==========================================
    // GET AUTHENTICATED DELIVERY AGENT
    // ==========================================

    private User getCurrentDeliveryAgent() {

        String email = getCurrentEmail();

        return userRepo.findByEmailAndRole(
                        email,
                        Role.DELIVERY_AGENT
                )
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Delivery agent access is required."
                        )
                );
    }
}