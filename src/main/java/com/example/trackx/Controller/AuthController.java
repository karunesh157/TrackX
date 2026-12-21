
package com.example.trackx.Controller;

import com.example.trackx.DTO.RegisterDto;
import com.example.trackx.DTO.LoginDto;
import com.example.trackx.DTO.AuthResponse;
import com.example.trackx.Service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {

        this.authService = authService;
    }

    // User Registration API

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterDto dto) {

        AuthResponse response = authService.register(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // User Login API

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginDto dto) {

        AuthResponse response = authService.login(dto);

        return ResponseEntity.ok(response);
    }
}
