package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.AgendaService.CompromissoDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Agenda da equipe (ADMIN e VENDEDOR). Regra de cliente conferida no serviço. */
@RestController
@RequestMapping("/v1/admin/crm/agenda")
public class AgendaController {
    private final AgendaService servico;

    AgendaController(AgendaService servico) {
        this.servico = servico;
    }

    public record NovoForm(
            @NotNull(message = "escolha o cliente") Long clienteId,
            Long orcamentoId,
            Long vendedorId,
            @NotNull(message = "escolha o tipo") Compromisso.Tipo tipo,
            @NotNull(message = "informe a data e hora") Instant quando,
            @Size(max = 500) String observacao) {}

    public record StatusForm(@NotNull Compromisso.Status status) {}

    @GetMapping
    public List<CompromissoDto> agenda() {
        return servico.agenda();
    }

    @PostMapping
    public CompromissoDto criar(@Valid @RequestBody NovoForm form) {
        return servico.criar(form.clienteId(), form.orcamentoId(), form.vendedorId(), form.tipo(), form.quando(), form.observacao());
    }

    @PostMapping("/{id}/status")
    public CompromissoDto status(@PathVariable long id, @Valid @RequestBody StatusForm form) {
        return servico.mudarStatus(id, form.status());
    }
}
