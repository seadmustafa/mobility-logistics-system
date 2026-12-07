package com.bekotravel.busreservation.route.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.route.dto.RouteRequest;
import com.bekotravel.busreservation.route.dto.RouteResponse;
import com.bekotravel.busreservation.route.dto.RouteStatusRequest;
import com.bekotravel.busreservation.route.dto.RouteStopRequest;
import com.bekotravel.busreservation.route.dto.RouteStopResponse;
import com.bekotravel.busreservation.route.entity.RouteStatus;
import com.bekotravel.busreservation.route.service.RouteService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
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

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Routes", description = "View: any authenticated user (ROUTE_VIEW). Manage: ADMIN (ROUTE_MANAGE).")
@RestController
@RequestMapping("/api/v1/routes")
public class RouteController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "code", "code", "name", "name", "origin", "origin", "destination", "destination",
            "createdAt", "createdAt");

    private final RouteService routeService;
    private final PageableFactory pageableFactory;

    public RouteController(RouteService routeService, PageableFactory pageableFactory) {
        this.routeService = routeService;
        this.pageableFactory = pageableFactory;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROUTE_VIEW')")
    public ApiResponse<PageResponse<RouteResponse>> list(@RequestParam(required = false) RouteStatus status,
                                                         @RequestParam(required = false) String q,
                                                         @RequestParam(required = false) Integer page,
                                                         @RequestParam(required = false) Integer size,
                                                         @RequestParam(required = false) String sort) {
        return ApiResponse.ok(routeService.list(status, q,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("code"))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('ROUTE_VIEW')")
    public ApiResponse<RouteResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(routeService.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('ROUTE_MANAGE')")
    public ApiResponse<RouteResponse> create(@Valid @RequestBody RouteRequest request) {
        return ApiResponse.ok(routeService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROUTE_MANAGE')")
    public ApiResponse<RouteResponse> update(@PathVariable UUID id, @Valid @RequestBody RouteRequest request) {
        return ApiResponse.ok(routeService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('ROUTE_MANAGE')")
    public ApiResponse<RouteResponse> changeStatus(@PathVariable UUID id,
                                                   @Valid @RequestBody RouteStatusRequest request) {
        return ApiResponse.ok(routeService.changeStatus(id, request.status()));
    }

    @GetMapping("/{id}/stops")
    @PreAuthorize("hasAuthority('ROUTE_VIEW')")
    public ApiResponse<List<RouteStopResponse>> stops(@PathVariable UUID id) {
        return ApiResponse.ok(routeService.listStops(id));
    }

    @PostMapping("/{id}/stops")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('ROUTE_MANAGE')")
    public ApiResponse<RouteStopResponse> addStop(@PathVariable UUID id,
                                                  @Valid @RequestBody RouteStopRequest request) {
        return ApiResponse.ok(routeService.addStop(id, request));
    }

    @PutMapping("/{id}/stops/{stopId}")
    @PreAuthorize("hasAuthority('ROUTE_MANAGE')")
    public ApiResponse<RouteStopResponse> updateStop(@PathVariable UUID id, @PathVariable UUID stopId,
                                                     @Valid @RequestBody RouteStopRequest request) {
        return ApiResponse.ok(routeService.updateStop(id, stopId, request));
    }
}
