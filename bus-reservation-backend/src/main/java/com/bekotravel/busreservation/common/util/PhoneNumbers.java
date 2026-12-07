package com.bekotravel.busreservation.common.util;

import java.util.Optional;

/**
 * Normalizes phone numbers to {@code +<country code><number>} so that the same number typed in different
 * ways ("+355 69 123 4567", "00355691234567", "+355-69-123-4567") is one value. A WhatsApp number must
 * carry its country code, so a number without one is rejected rather than guessed.
 */
public final class PhoneNumbers {

    private static final int MIN_DIGITS = 8;
    private static final int MAX_DIGITS = 15; // E.164

    private PhoneNumbers() {
    }

    /** @return the normalized number, or empty when the input is not an international number. */
    public static Optional<String> normalize(String raw) {
        if (raw == null) {
            return Optional.empty();
        }
        String compact = raw.strip().replaceAll("[\\s().\\-/]", "");
        String digits;
        if (compact.startsWith("+")) {
            digits = compact.substring(1);
        } else if (compact.startsWith("00")) {
            digits = compact.substring(2);
        } else {
            return Optional.empty();
        }
        if (digits.length() < MIN_DIGITS || digits.length() > MAX_DIGITS || !digits.chars().allMatch(Character::isDigit)
                || digits.charAt(0) == '0') {
            return Optional.empty();
        }
        return Optional.of("+" + digits);
    }

    /** True when both numbers normalize to the same value. */
    public static boolean sameNumber(String a, String b) {
        Optional<String> left = normalize(a);
        return left.isPresent() && left.equals(normalize(b));
    }
}
