package com.bekotravel.busreservation.journey.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.journey.dto.JourneyDetailsResponse;
import com.bekotravel.busreservation.journey.dto.JourneyRequest;
import com.bekotravel.busreservation.journey.dto.JourneyResponse;
import com.bekotravel.busreservation.journey.dto.JourneySearchCriteria;
import com.bekotravel.busreservation.journey.dto.JourneySeatMapResponse;
import com.bekotravel.busreservation.journey.dto.JourneyStatusRequest;
import com.bekotravel.busreservation.journey.dto.JourneySummaryResponse;
import com.bekotravel.busreservation.journey.entity.JourneyStatus;
import com.bekotravel.busreservation.journey.service.JourneyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Journeys", description = "Search, details and seat map are PUBLIC. Management: ADMIN. "
        + "GET /journeys/managed: ADMIN / STORE_MANAGER (own stores).")
@RestController
@RequestMapping("/api/v1/journeys")
public class JourneyController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "departureTime", "departureTime", "arrivalTime", "arrivalTime", "price", "price");

    private final JourneyService journeyService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public JourneyController(JourneyService journeyService, CurrentUserProvider currentUser,
                             PageableFactory pageableFactory) {
        this.journeyService = journeyService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @Operation(summary = "Search bookable journeys (PUBLIC)",
            description = "date is the local travel date in the business time zone. "
                    + "Price filters accept minimumPrice/maximumPrice (or minimum_price/maximum_price).")
    @SecurityRequirements
    @GetMapping
    public ApiResponse<PageResponse<JourneySummaryResponse>> search(
            @RequestParam(required = false) @Size(max = 100) String origin,
            @RequestParam(required = false) @Size(max = 100) String destination,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) @Min(1) @Max(10) Integer passengers,
            @RequestParam(required = false) @DecimalMin("0") BigDecimal minimumPrice,
            @RequestParam(required = false) @DecimalMin("0") BigDecimal maximumPrice,
            @RequestParam(name = "minimum_price", required = false) @DecimalMin("0") BigDecimal minimumPriceAlias,
            @RequestParam(name = "maximum_price", required = false) @DecimalMin("0") BigDecimal maximumPriceAlias,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        JourneySearchCriteria criteria = new JourneySearchCriteria(origin, destination, date, passengers,
                minimumPrice != null ? minimumPrice : minimumPriceAlias,
                maximumPrice != null ? maximumPrice : maximumPriceAlias);
        return ApiResponse.ok(journeyService.search(criteria,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("departureTime"))));
    }

    @Operation(summary = "Journeys of any status in the caller's store scope (staff)")
    @GetMapping("/managed")
    @PreAuthorize("hasAnyRole('ADMIN', 'STORE_MANAGER') and hasAuthority('JOURNEY_VIEW')")
    public ApiResponse<PageResponse<JourneyResponse>> managed(
            @RequestParam(required = false) UUID storeId,
            @RequestParam(required = false) UUID routeId,
            @RequestParam(required = false) JourneyStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort) {
        return ApiResponse.ok(journeyService.listManaged(currentUser.require(), storeId, routeId, status, from, to,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("departureTime"))));
    }

    @Operation(summary = "Journey details with route stops, bus and availability (PUBLIC)")
    @SecurityRequirements
    @GetMapping("/{id}")
    public ApiResponse<JourneyDetailsResponse> details(@PathVariable UUID id) {
        return ApiResponse.ok(journeyService.getDetails(id));
    }

    @Operation(summary = "Seat map with AVAILABLE / RESERVED / BLOCKED per seat (PUBLIC)")
    @SecurityRequirements
    @GetMapping("/{id}/seats")
    public ApiResponse<JourneySeatMapResponse> seats(@PathVariable UUID id) {
        return ApiResponse.ok(journeyService.getSeatMap(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('JOURNEY_CREATE')")
    public ApiResponse<JourneyResponse> create(@Valid @RequestBody JourneyRequest request) {
        return ApiResponse.ok(journeyService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('JOURNEY_UPDATE')")
    public ApiResponse<JourneyResponse> update(@PathVariable UUID id, @Valid @RequestBody JourneyRequest request) {
        return ApiResponse.ok(journeyService.update(id, request));
    }

    @Operation(summary = "Operational status transition: SCHEDULED→BOARDING→DEPARTED→COMPLETED")
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('JOURNEY_UPDATE')")
    public ApiResponse<JourneyResponse> changeStatus(@PathVariable UUID id,
                                                     @Valid @RequestBody JourneyStatusRequest request) {
        return ApiResponse.ok(journeyService.changeStatus(id, request.status()));
    }

    @Operation(summary = "Cancel a journey and all of its active reservations")
    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAuthority('JOURNEY_CANCEL')")
    public ApiResponse<JourneyResponse> cancel(@PathVariable UUID id) {
        return ApiResponse.ok(journeyService.cancel(id));
    }
}
