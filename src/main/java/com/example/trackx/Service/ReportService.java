package com.example.trackx.Service;

import com.example.trackx.DTO.ReportDto;
import com.example.trackx.Entity.Shipment;
import com.example.trackx.Repository.ShipRepo;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final ShipRepo shipRepo;

    public ReportService(ShipRepo shipRepo) {
        this.shipRepo = shipRepo;
    }

    // ==========================================
    // GENERATE REPORT
    // ==========================================

    public ReportDto generateReport(
            LocalDate startDate,
            LocalDate endDate
    ) {

        LocalDate today = LocalDate.now();

        if (startDate == null) {
            startDate = today.minusMonths(5)
                    .withDayOfMonth(1);
        }

        if (endDate == null) {
            endDate = today;
        }

        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                    "Start date cannot be after end date"
            );
        }

        List<Shipment> shipments =
                shipRepo.findByShipmentDateBetween(
                        startDate,
                        endDate
                );

        ReportDto report = new ReportDto();

        // ==========================================
        // SHIPMENT STATISTICS
        // ==========================================

        report.setTotalShipments(shipments.size());

        report.setPendingShipments(
                countStatus(shipments, "PENDING")
        );

        report.setConfirmedShipments(
                countStatus(shipments, "CONFIRMED")
        );

        report.setPickedUpShipments(
                countStatus(shipments, "PICKED_UP")
        );

        report.setInTransitShipments(
                countStatus(shipments, "IN_TRANSIT")
        );

        report.setOutForDeliveryShipments(
                countStatus(shipments, "OUT_FOR_DELIVERY")
        );

        report.setDeliveredShipments(
                countStatus(shipments, "DELIVERED")
        );

        // ==========================================
        // DELAYED SHIPMENTS
        // ==========================================

        long delayedShipments = shipments.stream()
                .filter(s ->
                        s.getExpectedDeliveryDate() != null
                )
                .filter(s ->
                        s.getExpectedDeliveryDate()
                                .isBefore(today)
                )
                .filter(s ->
                        !hasStatus(s, "DELIVERED")
                                && !hasStatus(s, "CANCELLED")
                                && !hasStatus(s, "CANCELED")
                )
                .count();

        report.setDelayedShipments(delayedShipments);

        // ==========================================
        // DELIVERY COMPLETION RATE
        // ==========================================

        long total = report.getTotalShipments();

        long delivered = report.getDeliveredShipments();

        double successRate = total == 0
                ? 0.0
                : (delivered * 100.0) / total;

        report.setDeliverySuccessRate(
                round(successRate)
        );

        // ==========================================
        // ON-TIME DELIVERY RATE
        // ==========================================

        List<Shipment> measurableDeliveries =
                shipments.stream()
                        .filter(s ->
                                hasStatus(s, "DELIVERED")
                        )
                        .filter(s ->
                                s.getActualDeliveryDate() != null
                        )
                        .filter(s ->
                                s.getExpectedDeliveryDate() != null
                        )
                        .toList();

        long onTimeDeliveries =
                measurableDeliveries.stream()
                        .filter(s ->
                                !s.getActualDeliveryDate()
                                        .isAfter(
                                                s.getExpectedDeliveryDate()
                                        )
                        )
                        .count();

        double onTimeRate =
                measurableDeliveries.isEmpty()
                        ? 0.0
                        : (onTimeDeliveries * 100.0)
                        / measurableDeliveries.size();

        report.setOnTimeDeliveryRate(
                round(onTimeRate)
        );

        // ==========================================
        // AVERAGE DELIVERY TIME
        // ==========================================

        double averageHours = shipments.stream()
                .filter(s ->
                        hasStatus(s, "DELIVERED")
                )
                .filter(s ->
                        s.getBookedAt() != null
                                && s.getDeliveredAt() != null
                )
                .filter(s ->
                        !s.getDeliveredAt()
                                .isBefore(s.getBookedAt())
                )
                .mapToDouble(s ->
                        Duration.between(
                                s.getBookedAt(),
                                s.getDeliveredAt()
                        ).toMinutes() / 60.0
                )
                .average()
                .orElse(0.0);

        report.setAverageDeliveryHours(
                round(averageHours)
        );

        // ==========================================
        // TOTAL PACKAGE WEIGHT
        // ==========================================

        double totalWeight = shipments.stream()
                .filter(s ->
                        s.getPackageWeight() != null
                )
                .mapToDouble(
                        Shipment::getPackageWeight
                )
                .sum();

        report.setTotalPackageWeight(
                round(totalWeight)
        );

        // ==========================================
        // STATUS DISTRIBUTION
        // ==========================================

        Map<String, Long> statusDistribution =
                new LinkedHashMap<>();

        statusDistribution.put(
                "PENDING",
                report.getPendingShipments()
        );

        statusDistribution.put(
                "CONFIRMED",
                report.getConfirmedShipments()
        );

        statusDistribution.put(
                "PICKED_UP",
                report.getPickedUpShipments()
        );

        statusDistribution.put(
                "IN_TRANSIT",
                report.getInTransitShipments()
        );

        statusDistribution.put(
                "OUT_FOR_DELIVERY",
                report.getOutForDeliveryShipments()
        );

        statusDistribution.put(
                "DELIVERED",
                report.getDeliveredShipments()
        );

        // Include any additional shipment statuses

        for (Shipment shipment : shipments) {

            String status = normalizeStatus(
                    shipment.getStatus()
            );

            if (!statusDistribution.containsKey(status)) {

                statusDistribution.put(
                        status,
                        countStatus(shipments, status)
                );
            }
        }

        report.setStatusDistribution(
                statusDistribution
        );

        // ==========================================
        // MONTHLY REPORTS
        // ==========================================

        report.setMonthlyReports(
                generateMonthlyReports(
                        shipments,
                        startDate,
                        endDate
                )
        );

        // ==========================================
        // DESTINATION REPORTS
        // ==========================================

        report.setDestinationReports(
                generateDestinationReports(shipments)
        );

        return report;
    }

    // ==========================================
    // MONTHLY SHIPMENT REPORT
    // ==========================================

    private List<ReportDto.MonthlyReport>
    generateMonthlyReports(
            List<Shipment> shipments,
            LocalDate startDate,
            LocalDate endDate
    ) {

        List<ReportDto.MonthlyReport> reports =
                new ArrayList<>();

        DateTimeFormatter formatter =
                DateTimeFormatter.ofPattern(
                        "MMM yyyy",
                        Locale.ENGLISH
                );

        YearMonth currentMonth =
                YearMonth.from(startDate);

        YearMonth lastMonth =
                YearMonth.from(endDate);

        while (!currentMonth.isAfter(lastMonth)) {

            YearMonth month = currentMonth;

            long booked = shipments.stream()
                    .filter(s ->
                            s.getShipmentDate() != null
                    )
                    .filter(s ->
                            YearMonth.from(
                                    s.getShipmentDate()
                            ).equals(month)
                    )
                    .count();

            long delivered = shipments.stream()
                    .filter(s ->
                            hasStatus(s, "DELIVERED")
                    )
                    .filter(s ->
                            s.getShipmentDate() != null
                    )
                    .filter(s ->
                            YearMonth.from(
                                    s.getShipmentDate()
                            ).equals(month)
                    )
                    .count();

            ReportDto.MonthlyReport monthlyReport =
                    new ReportDto.MonthlyReport();

            monthlyReport.setMonth(
                    month.format(formatter)
            );

            monthlyReport.setBooked(booked);

            monthlyReport.setDelivered(delivered);

            reports.add(monthlyReport);

            currentMonth =
                    currentMonth.plusMonths(1);
        }

        return reports;
    }

    // ==========================================
    // DESTINATION-WISE REPORT
    // ==========================================

    private List<ReportDto.DestinationReport>
    generateDestinationReports(
            List<Shipment> shipments
    ) {

        Map<String, ReportDto.DestinationReport> map =
                new LinkedHashMap<>();

        for (Shipment shipment : shipments) {

            String destination =
                    shipment.getDestination();

            if (destination == null
                    || destination.isBlank()) {

                destination = "Unknown";
            }

            destination = destination.trim();

            String key = destination.toLowerCase(
                    Locale.ROOT
            );

            String displayName = destination;

            ReportDto.DestinationReport destinationReport =
                    map.computeIfAbsent(
                            key,
                            value -> {

                                ReportDto.DestinationReport item =
                                        new ReportDto.DestinationReport();

                                item.setDestination(displayName);

                                return item;
                            }
                    );

            destinationReport.setTotalShipments(
                    destinationReport.getTotalShipments() + 1
            );

            if (hasStatus(shipment, "DELIVERED")) {

                destinationReport.setDeliveredShipments(
                        destinationReport.getDeliveredShipments() + 1
                );
            }
        }

        return map.values()
                .stream()
                .sorted(
                        Comparator.comparingLong(
                                ReportDto.DestinationReport
                                        ::getTotalShipments
                        ).reversed()
                )
                .toList();
    }

    // ==========================================
    // HELPER METHODS
    // ==========================================

    private long countStatus(
            List<Shipment> shipments,
            String status
    ) {

        return shipments.stream()
                .filter(s -> hasStatus(s, status))
                .count();
    }

    private boolean hasStatus(
            Shipment shipment,
            String status
    ) {

        return normalizeStatus(
                shipment.getStatus()
        ).equalsIgnoreCase(status);
    }

    private String normalizeStatus(String status) {

        if (status == null || status.isBlank()) {
            return "UNKNOWN";
        }

        return status.trim()
                .toUpperCase(Locale.ROOT);
    }

    private double round(double value) {

        return Math.round(value * 100.0) / 100.0;
    }
}