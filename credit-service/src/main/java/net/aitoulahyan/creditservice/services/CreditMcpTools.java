package net.aitoulahyan.creditservice.services;

import lombok.RequiredArgsConstructor;
import net.aitoulahyan.creditservice.entites.CreditRequest;
import net.aitoulahyan.creditservice.repository.CreditRequestRepository;
import org.springframework.ai.mcp.annotation.McpTool;
import org.springframework.ai.mcp.annotation.McpToolParam;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class CreditMcpTools {

    private final CreditRequestRepository repo;

    @McpTool(description = "Consulter les demandes de crédit d'un client")
    public List<CreditRequest> getCreditRequests(
            @McpToolParam(description = "Identifiant du client") String ownerSub) {

        return repo.findByOwnerSubOrderBySubmittedAtDesc(ownerSub);
    }
}