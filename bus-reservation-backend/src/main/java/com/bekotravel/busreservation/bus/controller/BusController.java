package com.bekotravel.busreservation.bus.controller;

import com.bekotravel.busreservation.bus.dto.BusRequest;
import com.bekotravel.busreservation.bus.dto.BusResponse;
import com.bekotravel.busreservation.bus.dto.BusStatusRequest;
import com.bekotravel.busreservation.bus.dto.CreateSeatsRequest;
import com.bekotravel.busreservation.bus.dto.SeatRequest;
import com.bekotravel.busreservation.bus.dto.SeatResponse;
import com.bekotravel.busreservation.bus.entity.BusStatus;
import com.bekotravel.busreservation.bus.service.BusService;
import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.util.PageableFactory;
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

@Tag(name = "Buses", description = "View: ADMIN, STORE_MANAGER (own stores). Manage buses and seat layouts: ADMIN.")
@RestController
@RequestMapping("/api/v1/buses")
public class BusController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "registrationNumber", "registrationNumber", "name", "name", "capacity", "capacity",
            "createdAt", "createdAt");

    private final BusService busService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public BusController(BusService busService, CurrentUserProvider currentUser, PageableFactory pageableFactory) {
        this.busService = busService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('BUS_VIEW')")
    public ApiResponse<PageResponse<BusResponse>> list(@RequestParam(required = false) BusStatus status,
                                                       @RequestParam(required = false) UUID storeId,
                                                       @RequestParam(required = false) String q,
                                                       @RequestParam(required = false) Integer page,
                                                       @RequestParam(required = false) Integer size,
                                                       @RequestParam(required = false) String sort) {
        return ApiResponse.ok(busService.list(currentUser.require(), status, storeId, q,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("registrationNumber"))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('BUS_VIEW')")
    public ApiResponse<BusResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(busService.get(currentUser.require(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('BUS_MANAGE')")
    public ApiResponse<BusResponse> create(@Valid @RequestBody BusRequest request) {
        return ApiResponse.ok(busService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('BUS_MANAGE')")
    public ApiResponse<BusResponse> update(@PathVariable UUID id, @Valid @RequestBody BusRequest request) {
        return ApiResponse.ok(busService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('BUS_MANAGE')")
    public ApiResponse<BusResponse> changeStatus(@PathVariable UUID id, @Valid @RequestBody BusStatusRequest request) {
        return ApiResponse.ok(busService.changeStatus(id, request.status()));
    }

    @GetMapping("/{id}/seats")
    @PreAuthorize("hasAuthority('BUS_VIEW')")
    public ApiResponse<List<SeatResponse>> seats(@PathVariable UUID id) {
        return ApiResponse.ok(busService.listSeats(currentUser.require(), id));
    }

    @PostMapping("/{id}/seats")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('BUS_MANAGE')")
    public ApiResponse<List<SeatResponse>> addSeats(@PathVariable UUID id,
                                                    @Valid @RequestBody CreateSeatsRequest request) {
        return ApiResponse.ok(busService.addSeats(id, request.seats()));
    }

    @PutMapping("/{id}/seats/{seatId}")
    @PreAuthorize("hasAuthority('BUS_MANAGE')")
    public ApiResponse<SeatResponse> updateSeat(@PathVariable UUID id, @PathVariable UUID seatId,
                                                @Valid @RequestBody SeatRequest request) {
        return ApiResponse.ok(busService.updateSeat(id, seatId, request));
    }
}
