package com.bekotravel.busreservation.analytics.controller;

import com.bekotravel.busreservation.analytics.dto.PageViewRequest;
import com.bekotravel.busreservation.analytics.service.VisitService;
import com.bekotravel.busreservation.common.web.PublicRateLimiter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Website statistics", description = "Anonymous page-view counter for the public website")
@RestController
public class PublicVisitController {

    private final VisitService visitService;
    private final PublicRateLimiter rateLimiter;

    public PublicVisitController(VisitService visitService, PublicRateLimiter rateLimiter) {
        this.visitService = visitService;
        this.rateLimiter = rateLimiter;
    }

    @Operation(summary = "Count a page view",
            description = "Sent by the website on every page change. No cookies; the IP is stored anonymized. "
                    + "Bots and /admin pages are ignored. Always 204.")
    @PostMapping("/api/v1/public/visits")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void record(@Valid @RequestBody PageViewRequest view, HttpServletRequest request) {
        rateLimiter.acquire(PublicRateLimiter.Bucket.VISIT, request.getRemoteAddr());
        visitService.record(view, request);
    }
}
