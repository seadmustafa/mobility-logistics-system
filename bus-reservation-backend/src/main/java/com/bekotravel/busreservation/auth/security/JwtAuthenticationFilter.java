package com.bekotravel.busreservation.auth.security;

import com.bekotravel.busreservation.common.exception.ErrorCode;
import com.bekotravel.busreservation.common.security.AuthenticatedUser;
import com.bekotravel.busreservation.permission.service.PermissionService;
import com.bekotravel.busreservation.user.entity.User;
import com.bekotravel.busreservation.user.entity.UserStatus;
import com.bekotravel.busreservation.user.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Authenticates Bearer tokens. On every request the user is reloaded so that deactivation, locking and
 * role changes take effect immediately. Invalid tokens do not short-circuit the chain: the failure reason is
 * stored as a request attribute and reported by the entry point only if the endpoint actually requires auth.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String AUTH_ERROR_ATTRIBUTE = JwtAuthenticationFilter.class.getName() + ".error";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PermissionService permissionService;
    private final TransactionTemplate readOnlyTx;
    private final Clock clock;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository,
                                   PermissionService permissionService, TransactionTemplate readOnlyTx,
                                   Clock clock) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.permissionService = permissionService;
        this.readOnlyTx = readOnlyTx;
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            authenticate(header.substring(BEARER_PREFIX.length()).trim(), request);
        }
        chain.doFilter(request, response);
    }

    private void authenticate(String token, HttpServletRequest request) {
        UUID userId;
        try {
            userId = jwtService.verifyAccessToken(token);
        } catch (JwtService.TokenValidationException e) {
            request.setAttribute(AUTH_ERROR_ATTRIBUTE, e.isExpired() ? ErrorCode.TOKEN_EXPIRED : ErrorCode.INVALID_TOKEN);
            return;
        }
        Optional<AuthenticatedUser> principal = readOnlyTx.execute(status -> loadPrincipal(userId));
        if (principal == null || principal.isEmpty()) {
            request.setAttribute(AUTH_ERROR_ATTRIBUTE, ErrorCode.INVALID_TOKEN);
            return;
        }
        AuthenticatedUser user = principal.get();
        Set<GrantedAuthority> authorities = new HashSet<>();
        user.roles().forEach(r -> authorities.add(new SimpleGrantedAuthority(r.authority())));
        user.permissions().forEach(p -> authorities.add(new SimpleGrantedAuthority(p)));
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(user, null, authorities);
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private Optional<AuthenticatedUser> loadPrincipal(UUID userId) {
        Instant now = Instant.now(clock);
        return userRepository.findByIdWithRoles(userId)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE && !u.isTemporarilyLocked(now))
                .map(this::toPrincipal);
    }

    private AuthenticatedUser toPrincipal(User user) {
        return new AuthenticatedUser(user.getId(), user.getUsername(), user.roleNames(),
                permissionService.effectivePermissions(user.getRoles()));
    }
}
