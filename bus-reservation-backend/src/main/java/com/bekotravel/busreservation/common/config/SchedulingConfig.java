package com.bekotravel.busreservation.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Enables {@code @Scheduled} jobs (hold expiry). */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
