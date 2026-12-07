package com.bekotravel.busreservation.analytics.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A page view sent by the website.
 *
 * @param path     the page path only (no query string, which could hold personal data), e.g. {@code /book}
 * @param referrer the full referrer URL of the first page of a visit; only its host is kept
 */
public record PageViewRequest(@NotBlank @Size(max = 200) @Pattern(regexp = "/[^?#]*") String path,
                              @Size(max = 500) String referrer) {
}
