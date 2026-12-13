package net.aitoulahyan.creditservice.repository;

import net.aitoulahyan.creditservice.entites.CreditRequest;
import net.aitoulahyan.creditservice.enums.CreditStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CreditRequestRepository extends JpaRepository<CreditRequest,String> {
    List<CreditRequest> findByCustomerId(String customerId);

    Optional<CreditRequest> findByReference(String reference);
    long countByStatus(CreditStatus status);
}
