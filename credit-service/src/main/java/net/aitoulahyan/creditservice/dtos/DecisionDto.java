package net.aitoulahyan.creditservice.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import net.aitoulahyan.creditservice.enums.CreditStatus;

public record DecisionDto(@NotNull CreditStatus status, @NotBlank String reason) {}