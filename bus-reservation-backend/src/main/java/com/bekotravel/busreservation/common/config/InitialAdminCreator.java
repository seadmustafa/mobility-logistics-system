package com.bekotravel.busreservation.common.config;

import com.bekotravel.busreservation.common.security.RoleName;
import com.bekotravel.busreservation.user.dto.CreateUserRequest;
import com.bekotravel.busreservation.user.repository.UserRepository;
import com.bekotravel.busreservation.user.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Creates the first administrator of a production database, which has no seeded users.
 * <p>
 * Set {@code INITIAL_ADMIN_USERNAME}, {@code INITIAL_ADMIN_EMAIL} and {@code INITIAL_ADMIN_PASSWORD} for one
 * start-up: if no user with that name exists, it is created with the ADMIN role. Then remove the password from
 * the environment and change it in the staff panel. When the variables are empty, nothing happens.
 */
@Slf4j
@Component
public class InitialAdminCreator implements ApplicationRunner {

    private final UserRepository userRepository;
    private final UserService userService;
    private final String username;
    private final String email;
    private final String password;

    public InitialAdminCreator(UserRepository userRepository, UserService userService,
                               @Value("${app.initial-admin.username:}") String username,
                               @Value("${app.initial-admin.email:}") String email,
                               @Value("${app.initial-admin.password:}") String password) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.username = username;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        createIfMissing(username, email, password);
    }

    /** @return true when the administrator was created now. */
    public boolean createIfMissing(String username, String email, String password) {
        if (isBlank(username) || isBlank(password)) {
            return false;
        }
        if (userRepository.existsByUsernameIgnoreCase(username.trim())) {
            log.info("Initial administrator '{}' already exists; INITIAL_ADMIN_PASSWORD can be removed.", username);
            return false;
        }
        if (password.length() < 12) {
            throw new IllegalStateException("INITIAL_ADMIN_PASSWORD must have at least 12 characters");
        }
        if (isBlank(email)) {
            throw new IllegalStateException("INITIAL_ADMIN_EMAIL is required to create the first administrator");
        }
        userService.create(new CreateUserRequest(username.trim(), email.trim(), password, "Beko", "Admin",
                RoleName.ADMIN, null, "sq"));
        log.warn("Created the initial administrator '{}'. Remove INITIAL_ADMIN_PASSWORD from the environment.",
                username);
        return true;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
