package br.com.agrojem.api.crm;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Conexão do WhatsApp (Evolution): status da instância, QR para parear e limpeza do chat. Só ADMIN (regra no SegurancaConfig). */
@RestController
@RequestMapping("/v1/admin/whatsapp")
public class WhatsappController {
    private final EvolutionService evolution;
    private final ConversaService conversas;

    WhatsappController(EvolutionService evolution, ConversaService conversas) {
        this.evolution = evolution;
        this.conversas = conversas;
    }

    public record Status(boolean configurado, String servidor, String instancia, String estado, long latenciaMs) {}

    public record Qr(String base64, boolean conectado) {}

    @GetMapping("/status")
    public Status status() {
        if (!evolution.configurado()) return new Status(false, null, null, null, 0);
        long inicio = System.nanoTime();
        String estado = evolution.estado();
        long latencia = (System.nanoTime() - inicio) / 1_000_000;
        return new Status(true, evolution.servidor(), evolution.instancia(), estado, latencia);
    }

    @GetMapping("/qr")
    public Qr qr() {
        if ("open".equals(evolution.estado())) return new Qr(null, true);
        return new Qr(evolution.qrCodeBase64(), false);
    }

    /** Desconecta o aparelho na Evolution e limpa as conversas do chat (clientes e orçamentos continuam intactos). */
    @PostMapping("/desconectar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desconectar() {
        evolution.desconectar();
        conversas.limparTudo();
    }

    /** Permite ao administrador limpar o chat mesmo quando o aparelho já foi desconectado pelo celular. */
    @DeleteMapping("/conversas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void limparConversas() {
        conversas.limparTudo();
    }
}
