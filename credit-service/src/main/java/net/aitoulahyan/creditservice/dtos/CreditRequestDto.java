package net.aitoulahyan.creditservice.dtos;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record CreditRequestDto(@NotNull @Positive BigDecimal amount,
                               @NotNull @Min(1) @Max(360) Integer durationMonths) {}