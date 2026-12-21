package com.example.trackx.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class BookingDto {

    // Customer Contact Information

    @NotBlank(message = "Customer phone number is required")
    @Pattern(
            regexp = "^[6-9][0-9]{9}$",
            message = "Enter a valid 10-digit mobile number"
    )
    private String customerPhone;

    // Pickup Information

    @NotBlank(message = "Source location is required")
    @Size(max = 100)
    private String sourceLocation;

    @NotBlank(message = "Pickup address is required")
    @Size(max = 255)
    private String pickupAddress;

    // Receiver Information

    @NotBlank(message = "Receiver name is required")
    @Size(max = 100)
    private String receiverName;

    @NotBlank(message = "Receiver phone number is required")
    @Pattern(
            regexp = "^[6-9][0-9]{9}$",
            message = "Enter a valid receiver mobile number"
    )
    private String receiverPhone;

    // Delivery Information

    @NotBlank(message = "Destination is required")
    @Size(max = 100)
    private String destination;

    @NotBlank(message = "Delivery address is required")
    @Size(max = 255)
    private String deliveryAddress;

    // Package Information

    @NotBlank(message = "Package type is required")
    @Size(max = 100)
    private String packageType;

    @Size(
            max = 1000,
            message = "Description cannot exceed 1000 characters"
    )
    private String packageDescription;

    @NotNull(message = "Package weight is required")
    @Positive(message = "Package weight must be greater than zero")
    private Double packageWeight;
}