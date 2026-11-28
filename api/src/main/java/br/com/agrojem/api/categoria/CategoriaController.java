package br.com.agrojem.api.categoria;

import br.com.agrojem.api.categoria.CategoriaDtos.CategoriaDto;
import br.com.agrojem.api.categoria.CategoriaDtos.CategoriaForm;
import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.ConteudoAlterado;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.comum.Slugs;
import br.com.agrojem.api.produto.ProdutoRepository;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** CRUD simples: a regra é pouca, então o controller fala direto com o repositório. */
@RestController
@Transactional
public class CategoriaController {
    private final CategoriaRepository categorias;
    private final ProdutoRepository produtos;
    private final ApplicationEventPublisher eventos;

    public CategoriaController(CategoriaRepository categorias, ProdutoRepository produtos, ApplicationEventPublisher eventos) {
        this.categorias = categorias;
        this.produtos = produtos;
        this.eventos = eventos;
    }

    @GetMapping({"/v1/categorias", "/v1/admin/categorias"})
    @Transactional(readOnly = true)
    public List<CategoriaDto> listar() {
        return categorias.findAllByOrderByOrdemAscNomeAsc().stream().map(CategoriaDto::de).toList();
    }

    @PostMapping("/v1/admin/categorias")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaDto criar(@Valid @RequestBody CategoriaForm form) {
        String slug = form.slug() == null || form.slug().isBlank() ? Slugs.de(form.nome(), 60) : form.slug();
        if (slug.isEmpty()) throw new CampoInvalidoException("slug", "informe um endereço válido");
        if (categorias.existsById(slug)) throw new RegraException(HttpStatus.CONFLICT, "Já existe uma categoria com o slug \"" + slug + "\".");
        Categoria c = new Categoria(slug);
        preencher(c, form);
        return CategoriaDto.de(categorias.save(c));
    }

    @PutMapping("/v1/admin/categorias/{slug}")
    public CategoriaDto editar(@PathVariable String slug, @Valid @RequestBody CategoriaForm form) {
        Categoria c = buscar(slug);
        preencher(c, form);
        return CategoriaDto.de(c);
    }

    @DeleteMapping("/v1/admin/categorias/{slug}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void apagar(@PathVariable String slug) {
        Categoria c = buscar(slug);
        if (c.isProtegida()) throw new RegraException(HttpStatus.CONFLICT, "Esta categoria é usada por páginas fixas do site e não pode ser apagada.");
        if (produtos.existsByCategoriaSlug(slug)) throw new RegraException(HttpStatus.CONFLICT, "Mova os produtos desta categoria antes de apagá-la.");
        categorias.delete(c);
        eventos.publishEvent(ConteudoAlterado.de("produtos"));
    }

    private void preencher(Categoria c, CategoriaForm form) {
        c.setNome(form.nome().trim());
        c.setDescricao(form.descricao().trim());
        c.setOrdem(form.ordem());
        c.setFrente(form.frente());
        eventos.publishEvent(ConteudoAlterado.de("produtos"));
    }

    private Categoria buscar(String slug) {
        return categorias.findById(slug).orElseThrow(() -> new NaoEncontradoException("Categoria não encontrada."));
    }
}
