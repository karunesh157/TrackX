package com.example.trackx.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class ResetPasswordDto {

    @NotBlank(message = "Reset token is required")
    @Size(max = 256)
    private String resetToken;

    @NotBlank(message = "New password is required")
    @Size(
            min = 8,
            max = 72,
            message = "Password must contain 8 to 72 characters"
    )
    private String newPassword;

    @NotBlank(message = "Confirm password is required")
    @Size(max = 72)
    private String confirmPassword;
}