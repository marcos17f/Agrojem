package br.com.agrojem.api.promocao;

import br.com.agrojem.api.promocao.PromocaoDtos.AtivaForm;
import br.com.agrojem.api.promocao.PromocaoDtos.PromocaoDto;
import br.com.agrojem.api.promocao.PromocaoDtos.PromocaoForm;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PromocaoController {
    private final PromocaoService servico;

    public PromocaoController(PromocaoService servico) {
        this.servico = servico;
    }

    @GetMapping("/v1/promocoes/ativas")
    public List<PromocaoDto> ativas() {
        return servico.vigentes();
    }

    @GetMapping("/v1/admin/promocoes")
    public List<PromocaoDto> todas() {
        return servico.todas();
    }

    @GetMapping("/v1/admin/promocoes/{id}")
    public PromocaoDto porId(@PathVariable long id) {
        return servico.porId(id);
    }

    @PostMapping("/v1/admin/promocoes")
    @ResponseStatus(HttpStatus.CREATED)
    public PromocaoDto criar(@Valid @RequestBody PromocaoForm form) {
        return servico.criar(form);
    }

    @PutMapping("/v1/admin/promocoes/{id}")
    public PromocaoDto editar(@PathVariable long id, @Valid @RequestBody PromocaoForm form) {
        return servico.editar(id, form);
    }

    @PatchMapping("/v1/admin/promocoes/{id}/ativa")
    public PromocaoDto ativa(@PathVariable long id, @RequestBody AtivaForm form) {
        return servico.alterarAtiva(id, form.ativa());
    }
}
