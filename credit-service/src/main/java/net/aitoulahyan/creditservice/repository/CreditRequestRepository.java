package net.aitoulahyan.creditservice.repository;

import net.aitoulahyan.creditservice.entites.CreditRequest;
import net.aitoulahyan.creditservice.enums.CreditStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CreditRequestRepository extends JpaRepository<CreditRequest, String> {
    List<CreditRequest> findByOwnerSubOrderBySubmittedAtDesc(String ownerSub);
    Optional<CreditRequest> findByReference(String reference);

    @Query("select count(c) from CreditRequest c where c.status = :status " +
            "and c.submittedAt >= :from and c.submittedAt < :to")
    long countByStatusBetween(CreditStatus status, LocalDateTime from, LocalDateTime to);

    @Query("select c.submittedAt, c.decidedAt from CreditRequest c where c.decidedAt is not null " +
            "and c.submittedAt >= :from and c.submittedAt < :to")
    List<Object[]> decidedDates(LocalDateTime from, LocalDateTime to);
}