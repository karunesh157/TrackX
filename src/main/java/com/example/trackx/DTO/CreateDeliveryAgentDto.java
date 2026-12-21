package com.example.trackx.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class CreateDeliveryAgentDto {

    // ==========================================
    // DELIVERY AGENT NAME
    // ==========================================

    @NotBlank(message = "Delivery agent name is required")
    @Size(
            min = 2,
            max = 100,
            message = "Name must contain 2 to 100 characters"
    )
    private String name;

    // ==========================================
    // EMAIL ADDRESS
    // ==========================================

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 254, message = "Email is too long")
    private String email;

    // ==========================================
    // PASSWORD
    // ==========================================

    @NotBlank(message = "Password is required")
    @Size(
            min = 8,
            max = 72,
            message = "Password must contain 8 to 72 characters"
    )
    @Pattern(
            regexp = "^[\\x21-\\x7E]+$",
            message = "Password must contain printable ASCII characters without spaces"
    )
    private String password;

}