package br.com.agrojem.api.crm;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Webhook público da Evolution (MESSAGES_UPSERT). Aberto, mas o serviço só aceita a instância/apikey da loja. */
@RestController
public class WhatsappWebhookController {
    private final ConversaService servico;

    WhatsappWebhookController(ConversaService servico) {
        this.servico = servico;
    }

    @PostMapping("/v1/publico/whatsapp/webhook")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void webhook(@RequestBody JsonNode body) {
        servico.receber(body);
    }
}
