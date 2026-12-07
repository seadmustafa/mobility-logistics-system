package com.bekotravel.busreservation.common.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PhoneNumbersTest {

    @Test
    void normalizesInternationalFormats() {
        assertThat(PhoneNumbers.normalize("+355 69 123 4567")).contains("+355691234567");
        assertThat(PhoneNumbers.normalize("00355-69-123-4567")).contains("+355691234567");
        assertThat(PhoneNumbers.normalize(" +39 (333) 123.4567 ")).contains("+393331234567");
    }

    @Test
    void rejectsNumbersWithoutCountryCodeOrGarbage() {
        assertThat(PhoneNumbers.normalize("069 123 4567")).isEmpty();
        assertThat(PhoneNumbers.normalize("+355 69 12a 4567")).isEmpty();
        assertThat(PhoneNumbers.normalize("+123")).isEmpty();
        assertThat(PhoneNumbers.normalize("+0355691234567")).isEmpty();
        assertThat(PhoneNumbers.normalize("+3556912345678901")).isEmpty();
        assertThat(PhoneNumbers.normalize(null)).isEmpty();
    }

    @Test
    void comparesNormalizedValues() {
        assertThat(PhoneNumbers.sameNumber("+355691234567", "00355 69 123 4567")).isTrue();
        assertThat(PhoneNumbers.sameNumber("+355691234567", "+355691234568")).isFalse();
        assertThat(PhoneNumbers.sameNumber("+355691234567", null)).isFalse();
    }
}
