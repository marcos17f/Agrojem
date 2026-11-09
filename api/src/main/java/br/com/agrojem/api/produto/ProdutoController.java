package br.com.agrojem.api.produto;

import br.com.agrojem.api.produto.ProdutoDtos.AtivoForm;
import br.com.agrojem.api.produto.ProdutoDtos.DestaqueForm;
import br.com.agrojem.api.produto.ProdutoDtos.ProdutoDto;
import br.com.agrojem.api.produto.ProdutoDtos.ProdutoForm;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Sem DELETE de propósito: produto só é desativado (mantém histórico de métricas e links antigos). */
@RestController
public class ProdutoController {
    private final ProdutoService servico;

    public ProdutoController(ProdutoService servico) {
        this.servico = servico;
    }

    @GetMapping("/v1/produtos")
    public List<ProdutoDto> ativos() {
        return servico.ativos();
    }

    @GetMapping("/v1/produtos/{slug}")
    public ProdutoDto porSlug(@PathVariable String slug) {
        return servico.ativoPorSlug(slug);
    }

    @GetMapping("/v1/redirecionamentos/produtos")
    public Map<String, String> redirecionamentos() {
        return servico.redirecionamentos();
    }

    @GetMapping("/v1/admin/produtos")
    public List<ProdutoDto> buscar(@RequestParam(required = false) String busca,
                                   @RequestParam(required = false) String categoria,
                                   @RequestParam(required = false) Boolean ativo) {
        return servico.buscar(busca, categoria, ativo);
    }

    @GetMapping("/v1/admin/produtos/{id}")
    public ProdutoDto porId(@PathVariable long id) {
        return servico.porId(id);
    }

    @PostMapping("/v1/admin/produtos")
    @ResponseStatus(HttpStatus.CREATED)
    public ProdutoDto criar(@Valid @RequestBody ProdutoForm form) {
        return servico.criar(form);
    }

    @PutMapping("/v1/admin/produtos/{id}")
    public ProdutoDto editar(@PathVariable long id, @Valid @RequestBody ProdutoForm form) {
        return servico.editar(id, form);
    }

    @PatchMapping("/v1/admin/produtos/{id}/ativo")
    public ProdutoDto ativo(@PathVariable long id, @RequestBody AtivoForm form) {
        return servico.alterarAtivo(id, form.ativo());
    }

    @PatchMapping("/v1/admin/produtos/{id}/destaque")
    public ProdutoDto destaque(@PathVariable long id, @RequestBody DestaqueForm form) {
        return servico.alterarDestaque(id, form.destaque());
    }

    @PostMapping("/v1/admin/produtos/{id}/duplicar")
    @ResponseStatus(HttpStatus.CREATED)
    public ProdutoDto duplicar(@PathVariable long id) {
        return servico.duplicar(id);
    }
}
