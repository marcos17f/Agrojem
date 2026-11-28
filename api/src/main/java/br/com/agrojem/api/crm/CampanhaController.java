package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.CampanhaService.CampanhaDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Campanhas de WhatsApp. ADMIN e GERENTE (regra no SegurancaConfig). O envio é feito aos poucos pelo agendador. */
@RestController
@RequestMapping("/v1/admin/crm/campanhas")
public class CampanhaController {
    private final CampanhaService servico;

    CampanhaController(CampanhaService servico) {
        this.servico = servico;
    }

    public record NovaCampanhaForm(
            @NotBlank(message = "dê um título") @Size(max = 120) String titulo,
            @NotBlank(message = "escreva a mensagem") @Size(max = 4000, message = "mensagem muito longa") String texto) {}

    @GetMapping
    public List<CampanhaDto> listar() {
        return servico.listar();
    }

    @GetMapping("/destinatarios")
    public Map<String, Long> destinatarios() {
        return Map.of("total", servico.destinatarios());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CampanhaDto criar(@Valid @RequestBody NovaCampanhaForm form) {
        return CampanhaDto.de(servico.criar(form.titulo(), form.texto()));
    }
}
