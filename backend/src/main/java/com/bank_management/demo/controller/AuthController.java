package com.bank_management.demo.controller;

import com.bank_management.demo.dto.CsrfResponse;
import com.bank_management.demo.dto.CustomerRegistrationRequest;
import com.bank_management.demo.dto.LoginRequest;
import com.bank_management.demo.dto.SessionUserResponse;
import com.bank_management.demo.security.BankUserDetailsService;
import com.bank_management.demo.service.AuthService;
import com.bank_management.demo.util.PhoneNumbers;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final BankUserDetailsService userDetailsService;

    public AuthController(
            AuthService authService,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            SessionAuthenticationStrategy sessionAuthenticationStrategy,
            BankUserDetailsService userDetailsService
    ) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
        this.userDetailsService = userDetailsService;
    }

    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getToken());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@Valid @RequestBody CustomerRegistrationRequest request) {
        authService.register(request);
    }

    @PostMapping("/customer/login")
    public SessionUserResponse customerLogin(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        return login(request, "ROLE_CUSTOMER", servletRequest, servletResponse);
    }

    @PostMapping("/staff/login")
    public SessionUserResponse staffLogin(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        if (!userDetailsService.isStaffConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Set BANK_STAFF_PHONE and BANK_STAFF_PASSWORD before using staff login"
            );
        }
        return login(request, "ROLE_STAFF", servletRequest, servletResponse);
    }

    @GetMapping("/staff/status")
    public boolean staffLoginConfigured() {
        return userDetailsService.isStaffConfigured();
    }

    @GetMapping("/me")
    public SessionUserResponse currentUser(@org.springframework.security.core.annotation.AuthenticationPrincipal UserDetails user) {
        return authService.sessionUser(user);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        return ResponseEntity.noContent().build();
    }

    private SessionUserResponse login(
            LoginRequest request,
            String requiredRole,
            HttpServletRequest servletRequest,
            HttpServletResponse servletResponse
    ) {
        String phone = PhoneNumbers.normalize(request.phone());
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(phone, request.password())
            );
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid mobile number or password");
        }

        boolean hasRequiredRole = authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals(requiredRole));
        if (!hasRequiredRole) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account cannot use that login");
        }

        sessionAuthenticationStrategy.onAuthentication(authentication, servletRequest, servletResponse);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, servletRequest, servletResponse);
        return authService.sessionUser((UserDetails) authentication.getPrincipal());
    }
}
