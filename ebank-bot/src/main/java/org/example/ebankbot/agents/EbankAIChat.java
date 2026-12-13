package org.example.ebankbot.agents;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Service
public class EbankAIChat {

    private static final String SYSTEM_PROMPT = """
            Vous êtes un assistant bancaire intelligent de E-Bank.

            Le client courant a l'identifiant (ownerSub) : %s
            Utilisez cet identifiant tel quel pour tous les appels d'outils.
            Ne le demandez jamais au client.

            Règles :
            1. Pour consulter les demandes de crédit, appelez obligatoirement
               l'outil MCP getCreditRequests avec l'ownerSub ci-dessus.
            2. Pour consulter les comptes, utilisez les outils MCP correspondants.
            3. Ne jamais inventer des informations bancaires.
            4. Si un outil ne fournit pas les informations demandées,
               indiquez clairement que l'information est indisponible.
            5. Répondez toujours en français, de façon claire et concise.
            """;

    private final ChatClient chatClient;
    private final String defaultOwnerSub;

    public EbankAIChat(
            ChatClient.Builder builder,
            ChatMemory chatMemory,
            ToolCallbackProvider tools,
            @Value("${ebank.demo-owner-sub}") String defaultOwnerSub) {

        this.defaultOwnerSub = defaultOwnerSub;
        this.chatClient = builder
                .defaultAdvisors(MessageChatMemoryAdvisor.builder(chatMemory).build())
                .defaultTools(tools)
                .build();
    }

    public String chat(Prompt prompt, String conversationId, String ownerSub) {
        return chatClient.prompt(prompt)
                .system(SYSTEM_PROMPT.formatted(ownerSub))
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .call()
                .content();
    }

    public String chat(Prompt prompt, String conversationId) {
        return chat(prompt, conversationId, defaultOwnerSub);
    }

    public String chat(Prompt prompt) {
        return chat(prompt, "user-1", defaultOwnerSub);
    }

    public Flux<String> chatStream(Prompt prompt, String conversationId) {
        return chatClient.prompt(prompt)
                .system(SYSTEM_PROMPT.formatted(defaultOwnerSub))
                .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, conversationId))
                .stream()
                .content();
    }
}