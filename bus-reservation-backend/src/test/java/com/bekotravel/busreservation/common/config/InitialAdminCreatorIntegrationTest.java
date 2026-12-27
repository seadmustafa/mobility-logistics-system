package com.bekotravel.busreservation.common.config;

import com.bekotravel.busreservation.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InitialAdminCreatorIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    InitialAdminCreator creator;

    @Test
    void createsTheFirstAdministratorOnceAndIgnoresEmptySettings() {
        assertThat(creator.createIfMissing("", "", "")).isFalse();

        assertThat(creator.createIfMissing("office", "office@bekotravel.al", "a-long-enough-password")).isTrue();
        assertThat(creator.createIfMissing("office", "office@bekotravel.al", "a-long-enough-password")).isFalse();

        Integer admins = jdbcTemplate.queryForObject("""
                select count(*) from users u join user_roles ur on ur.user_id = u.id
                join roles r on r.id = ur.role_id where u.username = 'office' and r.name = 'ADMIN'""", Integer.class);
        assertThat(admins).isEqualTo(1);
    }

    @Test
    void refusesAShortPassword() {
        assertThatThrownBy(() -> creator.createIfMissing("boss", "boss@bekotravel.al", "short"))
                .isInstanceOf(IllegalStateException.class);
    }
}
