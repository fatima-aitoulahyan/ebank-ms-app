package net.aitoulahyan.creditservice.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import net.aitoulahyan.creditservice.dtos.BotCreditRequestDto;
import net.aitoulahyan.creditservice.dtos.CreditRequestDto;
import net.aitoulahyan.creditservice.dtos.DashboardDto;
import net.aitoulahyan.creditservice.dtos.DecisionDto;
import net.aitoulahyan.creditservice.entites.CreditRequest;
import net.aitoulahyan.creditservice.enums.CreditSource;
import net.aitoulahyan.creditservice.repository.CreditRequestRepository;
import net.aitoulahyan.creditservice.services.CreditService;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/credits") @RequiredArgsConstructor
public class CreditController {
    private final CreditService service;
    private final CreditRequestRepository repo;

    private static String sub(JwtAuthenticationToken j) { return j.getToken().getSubject(); }
    private static boolean isAdvisor(JwtAuthenticationToken j) {
        return j.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADVISOR"));
    }

    @PostMapping
    @PreAuthorize("hasRole('CLIENT')")
    public CreditRequest create(@Valid @RequestBody CreditRequestDto dto, JwtAuthenticationToken jwt) {
        return service.create(sub(jwt), dto.amount(), dto.durationMonths(), CreditSource.ANGULAR);
    }

    // Appelé par l'outil MCP du bot (service account, rôle BOT)
    @PostMapping("/bot") @PreAuthorize("hasRole('BOT')")
    public CreditRequest createFromBot(@Valid @RequestBody BotCreditRequestDto dto) {
        return service.create(dto.ownerSub(), dto.amount(), dto.durationMonths(), CreditSource.TELEGRAM);
    }

    @GetMapping("/bot/mine/{ownerSub}") @PreAuthorize("hasRole('BOT')")
    public List<CreditRequest> botMine(@PathVariable String ownerSub) {
        return repo.findByOwnerSubOrderBySubmittedAtDesc(ownerSub);
    }

    @GetMapping("/mine") @PreAuthorize("hasRole('CLIENT')")
    public List<CreditRequest> mine(JwtAuthenticationToken jwt) {
        return repo.findByOwnerSubOrderBySubmittedAtDesc(sub(jwt));
    }

    @GetMapping("/{reference}") @PreAuthorize("hasAnyRole('CLIENT','ADVISOR')")
    public CreditRequest one(@PathVariable String reference, JwtAuthenticationToken jwt) {
        CreditRequest r = repo.findByReference(reference)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!isAdvisor(jwt) && !r.getOwnerSub().equals(sub(jwt)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return service.enrich(r);
    }

    @GetMapping @PreAuthorize("hasRole('ADVISOR')")
    public List<CreditRequest> all() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "submittedAt")).stream().map(service::enrich).toList();
    }

    @PutMapping("/{reference}/decision") @PreAuthorize("hasRole('ADVISOR')")
    public CreditRequest decide(@PathVariable String reference, @Valid @RequestBody DecisionDto dto,
                                JwtAuthenticationToken jwt) {
        return service.decide(reference, dto, jwt.getToken().getClaimAsString("preferred_username"));
    }

    @GetMapping("/dashboard") @PreAuthorize("hasRole('ADVISOR')")
    public DashboardDto dashboard(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDateTime f = from == null ? LocalDateTime.of(2000, 1, 1, 0, 0) : from.atStartOfDay();
        LocalDateTime t = to == null ? LocalDateTime.of(2999, 1, 1, 0, 0) : to.plusDays(1).atStartOfDay();
        return service.dashboard(f, t);
    }
}
