package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.OrcamentoDtos.Detalhe;
import br.com.agrojem.api.crm.OrcamentoDtos.EditarForm;
import br.com.agrojem.api.crm.OrcamentoDtos.GanhoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.NovoOrcamentoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.PerdidoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.PropostaForm;
import br.com.agrojem.api.crm.OrcamentoDtos.Quadro;
import br.com.agrojem.api.crm.OrcamentoDtos.ReabrirForm;
import br.com.agrojem.api.crm.OrcamentoDtos.ResponsavelForm;
import br.com.agrojem.api.crm.OrcamentoDtos.VersaoForm;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Um endpoint por botão do card. Permissão, transição e versão no OrcamentoService. */
@RestController
@RequestMapping("/v1/admin/crm/orcamentos")
public class OrcamentoController {
    private final OrcamentoService servico;

    OrcamentoController(OrcamentoService servico) {
        this.servico = servico;
    }

    /** vendedor=0 → só os da fila (sem dono). */
    @GetMapping
    public Quadro quadro(@RequestParam(required = false) Frente frente, @RequestParam(required = false) Long vendedor,
                         @RequestParam(required = false) Origem origem, @RequestParam(defaultValue = "false") boolean meuFoco) {
        return servico.quadro(frente, vendedor, origem, meuFoco);
    }

    @GetMapping("/{id}")
    public Detalhe detalhe(@PathVariable long id) {
        return servico.detalhe(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Detalhe criar(@Valid @RequestBody NovoOrcamentoForm form) {
        return servico.criar(form);
    }

    @PutMapping("/{id}")
    public Detalhe editar(@PathVariable long id, @Valid @RequestBody EditarForm form) {
        return servico.editar(id, form);
    }

    @PostMapping("/{id}/assumir")
    public Detalhe assumir(@PathVariable long id, @RequestBody(required = false) VersaoForm form) {
        return servico.assumir(id, versao(form));
    }

    @PostMapping("/{id}/responsavel")
    public Detalhe responsavel(@PathVariable long id, @Valid @RequestBody ResponsavelForm form) {
        return servico.atribuir(id, form.vendedorId(), form.versao());
    }

    @PostMapping("/{id}/proposta")
    public Detalhe proposta(@PathVariable long id, @Valid @RequestBody PropostaForm form) {
        return servico.proposta(id, form);
    }

    @PostMapping("/{id}/valor")
    public Detalhe valor(@PathVariable long id, @Valid @RequestBody PropostaForm form) {
        return servico.ajustarValor(id, form);
    }

    @PostMapping("/{id}/whatsapp")
    public Detalhe whatsapp(@PathVariable long id, @RequestBody(required = false) VersaoForm form) {
        return servico.enviarWhatsapp(id, versao(form));
    }

    @PostMapping("/{id}/lembrete")
    public Detalhe lembrete(@PathVariable long id, @RequestBody(required = false) VersaoForm form) {
        return servico.enviarLembrete(id, versao(form));
    }

    @PostMapping("/{id}/negociacao")
    public Detalhe negociacao(@PathVariable long id, @RequestBody(required = false) VersaoForm form) {
        return servico.negociacao(id, versao(form));
    }

    @PostMapping("/{id}/ganho")
    public Detalhe ganho(@PathVariable long id, @Valid @RequestBody GanhoForm form) {
        return servico.ganho(id, form);
    }

    @PostMapping("/{id}/perdido")
    public Detalhe perdido(@PathVariable long id, @Valid @RequestBody PerdidoForm form) {
        return servico.perdido(id, form);
    }

    @PostMapping("/{id}/voltar")
    public Detalhe voltar(@PathVariable long id, @RequestBody(required = false) VersaoForm form) {
        return servico.voltar(id, versao(form));
    }

    @PostMapping("/{id}/reabrir")
    public Detalhe reabrir(@PathVariable long id, @Valid @RequestBody ReabrirForm form) {
        return servico.reabrir(id, form.justificativa(), form.versao());
    }

    private static Long versao(VersaoForm form) {
        return form == null ? null : form.versao();
    }
}
