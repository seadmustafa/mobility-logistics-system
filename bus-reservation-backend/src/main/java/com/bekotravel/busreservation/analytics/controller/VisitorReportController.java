package com.bekotravel.busreservation.analytics.controller;

import com.bekotravel.busreservation.analytics.dto.VisitorReportResponse;
import com.bekotravel.busreservation.analytics.service.VisitService;
import com.bekotravel.busreservation.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Reports")
@RestController
public class VisitorReportController {

    private final VisitService visitService;

    public VisitorReportController(VisitService visitService) {
        this.visitService = visitService;
    }

    @Operation(summary = "Website visitors: today, the last 10 days, the last 30 days, countries, pages, devices",
            description = "ADMIN. Days are in Albanian time. Visitors are counted per day.")
    @GetMapping("/api/v1/reports/visitors")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('REPORT_VIEW')")
    public ApiResponse<VisitorReportResponse> visitors() {
        return ApiResponse.ok(visitService.report());
    }
}
