package net.aitoulahyan.creditservice.entites;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import lombok.*;
import net.aitoulahyan.creditservice.enums.CreditSource;
import net.aitoulahyan.creditservice.enums.CreditStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@AllArgsConstructor @NoArgsConstructor @Builder @Getter @Setter
public class CreditRequest {
    @Id
    private String id;
    private String reference;

    private String customerId;
    private BigDecimal amount;
    private Integer durationMonths;
    @Enumerated(EnumType.STRING)
    private CreditStatus status;
    private String decisionReason;
    private LocalDateTime submittedAt;
    private LocalDateTime decidedAt;

    @Enumerated(EnumType.STRING)
    private CreditSource source;
}

