package com.bekotravel.busreservation.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

import java.util.Locale;

/**
 * Resolves the request locale from Accept-Language. Only used for the optional human readable
 * message next to stable error codes; the React frontend owns UI translations.
 */
@Configuration
public class LocaleConfig {

    @Bean
    public LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(SupportedLanguage.locales());
        resolver.setDefaultLocale(Locale.ENGLISH);
        return resolver;
    }
}
