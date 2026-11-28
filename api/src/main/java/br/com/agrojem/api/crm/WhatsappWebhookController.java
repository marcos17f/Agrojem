package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.Limitador;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Webhook público da Evolution (MESSAGES_UPSERT). Aberto, com rate limit por IP e validação de instância/apikey. */
@RestController
public class WhatsappWebhookController {
    private final ConversaService servico;
    private final Limitador limitador;

    WhatsappWebhookController(ConversaService servico, Limitador limitador) {
        this.servico = servico;
        this.limitador = limitador;
    }

    @PostMapping("/v1/publico/whatsapp/webhook")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void webhook(@RequestBody JsonNode body, HttpServletRequest req) {
        limitador.verificar("webhook-whatsapp", limitador.ip(req), 120, Duration.ofMinutes(1));
        servico.receber(body);
    }
}
