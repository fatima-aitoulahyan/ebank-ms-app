package net.aitoulahyan.creditservice.entites;

import jakarta.persistence.*;
import lombok.*;
import net.aitoulahyan.creditservice.enums.CreditSource;
import net.aitoulahyan.creditservice.enums.CreditStatus;
import net.aitoulahyan.creditservice.model.Customer;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(indexes = {
        @Index(name = "idx_credit_owner", columnList = "ownerSub"),
        @Index(name = "idx_credit_submitted", columnList = "submittedAt")})
@AllArgsConstructor @NoArgsConstructor @Builder @Getter @Setter
public class CreditRequest {
    @Id
    private String id;

    @Column(unique = true, nullable = false)
    private String reference;

    @Column(nullable = false)
    private String ownerSub;

    private Long customerId;

    @Transient
    private Customer customer;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;
    @Column(nullable = false)
    private Integer durationMonths;

    @Enumerated(EnumType.STRING)
    private CreditStatus status;
    private String decisionReason;
    private String decidedBy;
    private LocalDateTime submittedAt;
    private LocalDateTime decidedAt;

    @Enumerated(EnumType.STRING)
    private CreditSource source;
}

