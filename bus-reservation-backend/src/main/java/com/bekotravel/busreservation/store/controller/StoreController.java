package com.bekotravel.busreservation.store.controller;

import com.bekotravel.busreservation.common.response.ApiResponse;
import com.bekotravel.busreservation.common.response.PageResponse;
import com.bekotravel.busreservation.common.security.CurrentUserProvider;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.store.dto.StoreRequest;
import com.bekotravel.busreservation.store.dto.StoreResponse;
import com.bekotravel.busreservation.store.dto.StoreStatusRequest;
import com.bekotravel.busreservation.store.entity.StoreStatus;
import com.bekotravel.busreservation.store.service.StoreService;
import io.swagger.v3.oas.annotations.Operation;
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

import java.util.Map;
import java.util.UUID;

@Tag(name = "Stores", description = "Stores/locations. View: ADMIN (all), STORE_MANAGER (assigned). Manage: ADMIN.")
@RestController
@RequestMapping("/api/v1/stores")
public class StoreController {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "code", "code", "name", "name", "city", "city", "createdAt", "createdAt");

    private final StoreService storeService;
    private final CurrentUserProvider currentUser;
    private final PageableFactory pageableFactory;

    public StoreController(StoreService storeService, CurrentUserProvider currentUser,
                           PageableFactory pageableFactory) {
        this.storeService = storeService;
        this.currentUser = currentUser;
        this.pageableFactory = pageableFactory;
    }

    @Operation(summary = "List stores in the caller's scope")
    @GetMapping
    @PreAuthorize("hasAuthority('STORE_VIEW')")
    public ApiResponse<PageResponse<StoreResponse>> list(@RequestParam(required = false) StoreStatus status,
                                                         @RequestParam(required = false) String q,
                                                         @RequestParam(required = false) Integer page,
                                                         @RequestParam(required = false) Integer size,
                                                         @RequestParam(required = false) String sort) {
        return ApiResponse.ok(storeService.list(currentUser.require(), status, q,
                pageableFactory.create(page, size, sort, SORT_FIELDS, Sort.by("code"))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('STORE_VIEW')")
    public ApiResponse<StoreResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(storeService.get(currentUser.require(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('STORE_MANAGE')")
    public ApiResponse<StoreResponse> create(@Valid @RequestBody StoreRequest request) {
        return ApiResponse.ok(storeService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('STORE_MANAGE')")
    public ApiResponse<StoreResponse> update(@PathVariable UUID id, @Valid @RequestBody StoreRequest request) {
        return ApiResponse.ok(storeService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('STORE_MANAGE')")
    public ApiResponse<StoreResponse> changeStatus(@PathVariable UUID id,
                                                   @Valid @RequestBody StoreStatusRequest request) {
        return ApiResponse.ok(storeService.changeStatus(id, request.status()));
    }
}
