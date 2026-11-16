package br.com.agrojem.api.crm;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Conexão do WhatsApp (Evolution): status da instância e QR para parear. Só ADMIN (regra no SegurancaConfig). */
@RestController
@RequestMapping("/v1/admin/whatsapp")
public class WhatsappController {
    private final EvolutionService evolution;

    WhatsappController(EvolutionService evolution) {
        this.evolution = evolution;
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

    @org.springframework.web.bind.annotation.PostMapping("/desconectar")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void desconectar() {
        evolution.desconectar();
    }
}
