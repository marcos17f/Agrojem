package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.ConversaService.ConversaDto;
import br.com.agrojem.api.crm.ConversaService.MensagemDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Caixa de WhatsApp do painel. Permissão de cliente (admin ou dono da carteira) conferida no serviço. */
@RestController
@RequestMapping("/v1/admin/crm/conversas")
public class ConversaController {
    private final ConversaService servico;

    ConversaController(ConversaService servico) {
        this.servico = servico;
    }

    public record ResponderForm(@NotBlank(message = "escreva a mensagem") @Size(max = 4000, message = "mensagem muito longa") String texto) {}

    @GetMapping
    public List<ConversaDto> conversas() {
        return servico.conversas();
    }

    @GetMapping("/{clienteId}")
    public List<MensagemDto> historico(@PathVariable long clienteId) {
        return servico.historico(clienteId);
    }

    public record FotoDto(String url) {}

    /** Foto de perfil do WhatsApp do cliente; url null = sem foto (o painel mostra as iniciais). */
    @GetMapping("/{clienteId}/foto")
    public FotoDto foto(@PathVariable long clienteId) {
        return new FotoDto(servico.foto(clienteId));
    }

    @PostMapping("/{clienteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void responder(@PathVariable long clienteId, @Valid @RequestBody ResponderForm form) {
        servico.responder(clienteId, form.texto());
    }
}
