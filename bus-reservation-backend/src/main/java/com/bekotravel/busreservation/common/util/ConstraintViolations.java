package com.bekotravel.busreservation.common.util;

import org.springframework.dao.DataIntegrityViolationException;

import java.util.Locale;

/** Helpers to recognise which database constraint caused a {@link DataIntegrityViolationException}. */
public final class ConstraintViolations {

    private ConstraintViolations() {
    }

    public static boolean isViolationOf(Throwable ex, String constraintName) {
        Throwable current = ex;
        String needle = constraintName.toLowerCase(Locale.ROOT);
        while (current != null) {
            if (current instanceof org.hibernate.exception.ConstraintViolationException cve
                    && cve.getConstraintName() != null
                    && cve.getConstraintName().toLowerCase(Locale.ROOT).contains(needle)) {
                return true;
            }
            String message = current.getMessage();
            if (message != null && message.toLowerCase(Locale.ROOT).contains(needle)) {
                return true;
            }
            current = current.getCause() == current ? null : current.getCause();
        }
        return false;
    }
}
