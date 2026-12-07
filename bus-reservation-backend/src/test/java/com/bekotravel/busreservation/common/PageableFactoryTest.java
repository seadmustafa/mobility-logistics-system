package com.bekotravel.busreservation.common;

import com.bekotravel.busreservation.common.exception.BusinessException;
import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.util.PageableFactory;
import com.bekotravel.busreservation.support.TestProperties;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PageableFactoryTest {

    private final PageableFactory factory = new PageableFactory(TestProperties.defaults());
    private final Map<String, String> allowed = Map.of("departureTime", "departureTime", "price", "price");

    @Test
    void appliesDefaultsAndWhitelistedSort() {
        Pageable defaults = factory.create(null, null, null, allowed, Sort.by("departureTime"));
        assertThat(defaults.getPageNumber()).isZero();
        assertThat(defaults.getPageSize()).isEqualTo(20);

        Pageable sorted = factory.create(1, 50, "price,desc", allowed, Sort.unsorted());
        assertThat(sorted.getSort().getOrderFor("price").getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void rejectsUnknownSortFieldsAndOversizedPages() {
        assertThatThrownBy(() -> factory.create(0, 20, "passwordHash,asc", allowed, Sort.unsorted()))
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.INVALID_SORT_FIELD);
        assertThatThrownBy(() -> factory.create(0, 101, null, allowed, Sort.unsorted()))
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.INVALID_PARAMETER);
        assertThatThrownBy(() -> factory.create(0, 20, "price,sideways", allowed, Sort.unsorted()))
                .isInstanceOf(BusinessException.class);
    }
}
