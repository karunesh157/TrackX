package com.example.trackx.DTO;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
public class AssignDeliveryAgentDto {

    @NotNull(message = "Delivery agent ID is required")
    @Positive(message = "Delivery agent ID must be greater than zero")
    private Long deliveryAgentId;

}