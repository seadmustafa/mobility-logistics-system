package com.bekotravel.busreservation.common.config;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/** Languages supported by the platform (ISO 639-1 codes). */
public enum SupportedLanguage {
    SQ("sq"), EN("en"), IT("it"), FR("fr");

    private final String code;

    SupportedLanguage(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    public static boolean isSupported(String code) {
        return code != null && Arrays.stream(values()).anyMatch(l -> l.code.equals(code));
    }

    public static List<Locale> locales() {
        return Arrays.stream(values()).map(l -> Locale.forLanguageTag(l.code)).toList();
    }
}
