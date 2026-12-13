package net.aitoulahyan.creditservice.dtos;

public record DashboardDto(long pending, long accepted, long refused, double avgDecisionHours) {}