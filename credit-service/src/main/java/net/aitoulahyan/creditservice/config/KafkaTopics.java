package net.aitoulahyan.creditservice.config;


import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaTopics {
    @Bean
    NewTopic created() { return TopicBuilder.name("credit.created").partitions(3).replicas(1).build(); }
    @Bean NewTopic decided() { return TopicBuilder.name("credit.decided").partitions(3).replicas(1).build(); }
}