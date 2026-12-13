package net.aitoulahyan.creditservice.events;

import net.aitoulahyan.creditservice.enums.CreditSource;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CreditEvent(String eventId, String type, String reference, String ownerSub,
                          BigDecimal amount, Integer durationMonths, String status,
                          String reason, CreditSource source, LocalDateTime occurredAt) {}