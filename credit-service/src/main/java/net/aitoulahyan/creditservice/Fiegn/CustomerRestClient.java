package net.aitoulahyan.creditservice.Fiegn;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import net.aitoulahyan.creditservice.model.Customer;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "customer-service")
public interface CustomerRestClient {

    // Affichage : tolérant à la panne
    @GetMapping("/customers/{id}")
    @CircuitBreaker(name = "CustomerService", fallbackMethod = "getDefaultCustomer")
    Customer getCustomerById(@PathVariable Long id);

    default Customer getDefaultCustomer(Long id, Exception e) {
        return Customer.builder().id(id).name("Not name").email("Not email").build();
    }

    // Dépôt : PAS de fallback, une panne doit refuser le dépôt
    @GetMapping("/customers/by-keycloak/{sub}")
    Customer getByKeycloakId(@PathVariable String sub);
}