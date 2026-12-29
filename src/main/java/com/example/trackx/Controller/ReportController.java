package com.example.trackx.Controller;

import com.example.trackx.DTO.ReportDto;
import com.example.trackx.Service.ReportService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasRole('ADMIN')")
public class ReportController {

    private final ReportService reportService;

    public ReportController(
            ReportService reportService
    ) {
        this.reportService = reportService;
    }

    // ==========================================
    // GENERATE SHIPMENT REPORT
    // ==========================================

    @GetMapping
    public ResponseEntity<ReportDto> getReport(

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate startDate,

            @RequestParam(required = false)
            @DateTimeFormat(
                    iso = DateTimeFormat.ISO.DATE
            )
            LocalDate endDate

    ) {

        LocalDate today = LocalDate.now();

        LocalDate effectiveStart = startDate == null
                ? today.minusMonths(5).withDayOfMonth(1)
                : startDate;

        LocalDate effectiveEnd = endDate == null
                ? today
                : endDate;

        if (effectiveStart.isAfter(effectiveEnd)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start date cannot be after end date"
            );
        }

        if (effectiveEnd.isAfter(
                effectiveStart.plusYears(5)
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Report date range cannot exceed 5 years"
            );
        }

        ReportDto report =
                reportService.generateReport(
                        effectiveStart,
                        effectiveEnd
                );

        return ResponseEntity.ok(report);
    }
}