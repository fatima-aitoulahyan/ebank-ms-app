package net.aitoulahyan.creditservice.dtos;

public record OutboxEvent(String topic, CreditEvent event) {}