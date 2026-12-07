package com.bekotravel.busreservation.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    public static final String BEARER = "bearerAuth";

    private static final String DESCRIPTION = """
            REST API for the Bus Ticket Reservation System.

            **Authentication**: call `POST /api/v1/auth/login`, then send `Authorization: Bearer <accessToken>`.
            Refresh with `POST /api/v1/auth/refresh` (refresh tokens rotate on every use).

            **Roles**: `ADMIN`, `STORE_MANAGER` (always scoped to assigned stores), `USER` (own data only).

            **Responses** are wrapped: `{ success, data, message, error, timestamp }`. Errors carry a stable
            `error.code` (e.g. `SEAT_ALREADY_RESERVED`) that the frontend maps to localized text; `error.message`
            is a default text localized via `Accept-Language` (sq, en, it, fr).

            **Pagination**: `page` (0-based, default 0), `size` (default 20, max 100), `sort=field,asc|desc`
            on whitelisted fields only.

            **Reservation flow**: search `GET /journeys` → `GET /journeys/{id}/seats` → `POST /reservations`
            (409 `SEAT_ALREADY_RESERVED` if another request won the seat) → `GET /reservations/{id}/ticket`
            → staff `POST /checkins` with the ticket number or QR payload.
            """;

    @Bean
    public OpenAPI busReservationOpenApi() {
        return new OpenAPI()
                .info(new Info().title("Bus Reservation API").version("v1").description(DESCRIPTION))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
