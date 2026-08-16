package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.LoginRequest;
import com.finance.finance_tracker.dto.LoginResponse;
import com.finance.finance_tracker.dto.RegisterRequest;
import com.finance.finance_tracker.dto.RegisterResponse;
import com.finance.finance_tracker.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "APIs for User Authentication")
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Register User", description = "Register a new user in the Finance Tracker application")
    @PostMapping("/register")
    public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @Operation(summary = "Login User", description = "Authenticate user and generate JWT token")
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}