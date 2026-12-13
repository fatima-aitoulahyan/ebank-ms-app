package net.aitoulahyan.creditservice.dtos;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record BotCreditRequestDto(@NotBlank String ownerSub, @NotNull @Positive BigDecimal amount,
                                  @NotNull @Min(1) @Max(360) Integer durationMonths) {}