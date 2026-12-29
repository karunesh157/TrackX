package com.example.trackx.DTO;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
public class ReportDto {

    // Shipment statistics
    private long totalShipments;
    private long pendingShipments;
    private long confirmedShipments;
    private long pickedUpShipments;
    private long inTransitShipments;
    private long outForDeliveryShipments;
    private long deliveredShipments;
    private long delayedShipments;

    // Performance statistics
    private double deliverySuccessRate;
    private double onTimeDeliveryRate;
    private double averageDeliveryHours;

    // Package statistics
    private double totalPackageWeight;

    // Chart data
    private Map<String, Long> statusDistribution;

    private List<MonthlyReport> monthlyReports;

    private List<DestinationReport> destinationReports;

    // Monthly shipment report
    @Getter
    @Setter
    @NoArgsConstructor
    public static class MonthlyReport {

        private String month;
        private long booked;
        private long delivered;
    }

    // Destination-wise report
    @Getter
    @Setter
    @NoArgsConstructor
    public static class DestinationReport {

        private String destination;
        private long totalShipments;
        private long deliveredShipments;
    }
}