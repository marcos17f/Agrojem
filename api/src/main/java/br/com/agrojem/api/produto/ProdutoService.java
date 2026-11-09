package br.com.agrojem.api.produto;

import br.com.agrojem.api.categoria.CategoriaRepository;
import br.com.agrojem.api.comum.ConteudoAlterado;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.comum.Slugs;
import br.com.agrojem.api.produto.ProdutoDtos.ProdutoDto;
import br.com.agrojem.api.produto.ProdutoDtos.ProdutoForm;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProdutoService {
    private final ProdutoRepository produtos;
    private final CategoriaRepository categorias;
    private final ApplicationEventPublisher eventos;

    public ProdutoService(ProdutoRepository produtos, CategoriaRepository categorias, ApplicationEventPublisher eventos) {
        this.produtos = produtos;
        this.categorias = categorias;
        this.eventos = eventos;
    }

    @Transactional(readOnly = true)
    public List<ProdutoDto> ativos() {
        return produtos.findAllByAtivoTrueOrderByOrdemAscIdAsc().stream().map(ProdutoDto::de).toList();
    }

    @Transactional(readOnly = true)
    public ProdutoDto ativoPorSlug(String slug) {
        return produtos.findBySlugAndAtivoTrue(slug).map(ProdutoDto::de)
                .orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
    }

    /** shortcut: filtra em memória (catálogo de dezenas de itens); com milhares, trocar por consulta paginada. */
    @Transactional(readOnly = true)
    public List<ProdutoDto> buscar(String busca, String categoria, Boolean ativo) {
        String q = busca == null ? "" : normalizar(busca.trim());
        return produtos.findAllByOrderByOrdemAscIdAsc().stream()
                .filter(p -> categoria == null || categoria.isBlank() || p.getCategoriaSlug().equals(categoria))
                .filter(p -> ativo == null || p.isAtivo() == ativo)
                .filter(p -> q.isEmpty() || normalizar(p.getNome() + " " + p.getMarca() + " " + p.getSlug()).contains(q))
                .map(ProdutoDto::de).toList();
    }

    @Transactional(readOnly = true)
    public ProdutoDto porId(long id) {
        return ProdutoDto.de(buscar(id));
    }

    public ProdutoDto criar(ProdutoForm form) {
        Produto p = new Produto();
        p.setSlug(slugLivre(form.slug(), form.nome(), null));
        p.setOrdem(produtos.proximaOrdem());
        preencher(p, form);
        return salvar(p);
    }

    public ProdutoDto editar(long id, ProdutoForm form) {
        Produto p = buscar(id);
        if (form.slug() != null && !form.slug().isBlank() && !form.slug().equals(p.getSlug())) {
            p.setSlug(slugLivre(form.slug(), form.nome(), p.getSlug()));
        }
        preencher(p, form);
        return salvar(p);
    }

    public ProdutoDto alterarAtivo(long id, boolean ativo) {
        Produto p = buscar(id);
        p.setAtivo(ativo);
        return salvar(p);
    }

    public ProdutoDto alterarDestaque(long id, boolean destaque) {
        Produto p = buscar(id);
        p.setDestaque(destaque);
        return salvar(p);
    }

    public ProdutoDto duplicar(long id) {
        Produto original = buscar(id);
        return salvar(original.copia(slugLivre(null, original.getSlug() + " copia", null), produtos.proximaOrdem()));
    }

    private ProdutoDto salvar(Produto p) {
        Produto salvo = produtos.save(p);
        eventos.publishEvent(ConteudoAlterado.de("produtos"));
        return ProdutoDto.de(salvo);
    }

    private void preencher(Produto p, ProdutoForm f) {
        if (!categorias.existsById(f.categoria())) throw new RegraException(HttpStatus.BAD_REQUEST, "Categoria inexistente.");
        p.setNome(f.nome().trim());
        p.setCategoriaSlug(f.categoria());
        p.setDivisao(f.divisao());
        p.setMarca(f.marca().trim());
        p.setResumo(f.resumo().trim());
        p.setDescricao(f.descricao().trim());
        p.setDestaques(new ArrayList<>(f.destaques()));
        p.setEspecificacoes(f.especificacoes() == null || f.especificacoes().isEmpty() ? null : new ArrayList<>(f.especificacoes()));
        p.setIcone(f.icone());
        p.setSelo(vazioViraNulo(f.selo()));
        p.setMetaTitulo(vazioViraNulo(f.metaTitulo()));
        p.setMetaDescricao(vazioViraNulo(f.metaDescricao()));
        p.getFotos().clear();
        p.getFotos().addAll(f.fotos());
        p.setDestaque(f.destaque());
    }

    /** Slug informado tem que estar livre; slug automático ganha sufixo -2, -3... até ficar único. */
    private String slugLivre(String informado, String nome, String atual) {
        if (informado != null && !informado.isBlank()) {
            if (!informado.equals(atual) && produtos.existsBySlug(informado)) {
                throw new RegraException(HttpStatus.CONFLICT, "Já existe um produto com o endereço \"" + informado + "\".");
            }
            return informado;
        }
        String base = Slugs.de(nome);
        String slug = base;
        for (int i = 2; produtos.existsBySlug(slug); i++) slug = base + "-" + i;
        return slug;
    }

    private Produto buscar(long id) {
        return produtos.findById(id).orElseThrow(() -> new NaoEncontradoException("Produto não encontrado."));
    }

    private static String vazioViraNulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String normalizar(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }
}
