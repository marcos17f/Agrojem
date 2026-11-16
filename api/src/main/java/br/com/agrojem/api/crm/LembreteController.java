package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.OrcamentoService.LembreteDto;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Lembretes: propostas em aberto esperando resposta, com a mensagem de follow-up pronta. Permissão no serviço. */
@RestController
@RequestMapping("/v1/admin/crm/lembretes")
public class LembreteController {
    private final OrcamentoService servico;

    LembreteController(OrcamentoService servico) {
        this.servico = servico;
    }

    @GetMapping
    public List<LembreteDto> lembretes() {
        return servico.lembretes();
    }
}
