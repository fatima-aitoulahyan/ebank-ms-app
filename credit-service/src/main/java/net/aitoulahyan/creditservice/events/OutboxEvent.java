package net.aitoulahyan.creditservice.events;

public record OutboxEvent(String topic, CreditEvent event) {}