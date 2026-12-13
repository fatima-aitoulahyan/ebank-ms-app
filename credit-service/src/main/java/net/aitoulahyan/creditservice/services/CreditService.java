package net.aitoulahyan.creditservice.services;

import feign.FeignException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import net.aitoulahyan.creditservice.Fiegn.CustomerRestClient;
import net.aitoulahyan.creditservice.events.CreditEvent;
import net.aitoulahyan.creditservice.dtos.DashboardDto;
import net.aitoulahyan.creditservice.dtos.DecisionDto;
import net.aitoulahyan.creditservice.events.OutboxEvent;
import net.aitoulahyan.creditservice.entites.CreditRequest;
import net.aitoulahyan.creditservice.enums.CreditSource;
import net.aitoulahyan.creditservice.enums.CreditStatus;
import net.aitoulahyan.creditservice.model.Customer;
import net.aitoulahyan.creditservice.repository.CreditRequestRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CreditService {
    private final CreditRequestRepository repo;
    private final CustomerRestClient customers;
    private final ApplicationEventPublisher publisher;

    @Transactional
    public CreditRequest create(String ownerSub, BigDecimal amount, Integer months, CreditSource source) {
        Customer c;
        try { c = customers.getByKeycloakId(ownerSub); }
        catch (FeignException.NotFound e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Client inconnu");
        } catch (FeignException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Service client indisponible, réessayez plus tard");
        }
        CreditRequest r = CreditRequest.builder()
                .id(UUID.randomUUID().toString())
                .reference("CR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .ownerSub(ownerSub).customerId(c.getId())
                .customer(c)
                .amount(amount).durationMonths(months)
                .status(CreditStatus.PENDING).source(source)
                .submittedAt(LocalDateTime.now()).build();
        repo.save(r);
        publisher.publishEvent(event("CREDIT_CREATED", "credit.created", r));
        return r;
    }

    @Transactional
    public CreditRequest decide(String reference, DecisionDto d, String advisor) {

        CreditRequest r = repo.findByReference(reference)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND));

        if (r.getStatus() != CreditStatus.PENDING)
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Demande déjà traitée");

        if (d.status() == CreditStatus.PENDING)
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Décision invalide");

        r.setStatus(d.status());
        r.setDecisionReason(d.reason());
        r.setDecidedBy(advisor);
        r.setDecidedAt(LocalDateTime.now());

        repo.save(r);

        publisher.publishEvent(
                event("CREDIT_DECIDED", "credit.decided", r));

        return enrich(r);
    }

    public DashboardDto dashboard(LocalDateTime from, LocalDateTime to) {
        double avg = repo.decidedDates(from, to).stream()
                .mapToLong(x -> Duration.between((LocalDateTime) x[0], (LocalDateTime) x[1]).getSeconds())
                .average().orElse(0) / 3600.0;
        return new DashboardDto(
                repo.countByStatusBetween(CreditStatus.PENDING, from, to),
                repo.countByStatusBetween(CreditStatus.ACCEPTED, from, to),
                repo.countByStatusBetween(CreditStatus.REFUSED, from, to), avg);
    }

    public CreditRequest enrich(CreditRequest r) {
        r.setCustomer(customers.getCustomerById(r.getCustomerId()));
        return r;
    }

    private OutboxEvent event(String type, String topic, CreditRequest r) {
        return new OutboxEvent(topic, new CreditEvent(UUID.randomUUID().toString(), type,
                r.getReference(), r.getOwnerSub(), r.getAmount(), r.getDurationMonths(),
                r.getStatus().name(), r.getDecisionReason(), r.getSource(), LocalDateTime.now()));
    }
}
