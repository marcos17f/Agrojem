package br.com.agrojem.api.produto;

import br.com.agrojem.api.categoria.CategoriaRepository;
import br.com.agrojem.api.comum.CampoInvalidoException;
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
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProdutoService {
    private final ProdutoRepository produtos;
    private final CategoriaRepository categorias;
    private final ApplicationEventPublisher eventos;
    private final JdbcClient jdbc;

    public ProdutoService(ProdutoRepository produtos, CategoriaRepository categorias, ApplicationEventPublisher eventos, JdbcClient jdbc) {
        this.jdbc = jdbc;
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

    /** Endereços antigos → atuais, só de produtos ativos. O site usa para redirecionar 308 (não perde o Google). */
    @Transactional(readOnly = true)
    public Map<String, String> redirecionamentos() {
        return jdbc.sql("SELECT a.slug AS antigo, p.slug AS atual FROM produto_slug_antigo a JOIN produto p ON p.id = a.produto_id WHERE p.ativo")
                .query((rs, i) -> Map.entry(rs.getString("antigo"), rs.getString("atual"))).list().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    public ProdutoDto criar(ProdutoForm form) {
        Produto p = new Produto();
        p.setSlug(slugLivre(form.slug(), form.nome(), null));
        liberarSlugAntigo(p.getSlug());
        p.setOrdem(produtos.proximaOrdem());
        preencher(p, form);
        return salvar(p);
    }

    public ProdutoDto editar(long id, ProdutoForm form) {
        Produto p = buscar(id);
        RegraException.conferirVersao(form.versao(), p.getVersao());
        if (form.slug() != null && !form.slug().isBlank() && !form.slug().equals(p.getSlug())) {
            String antigo = p.getSlug();
            p.setSlug(slugLivre(form.slug(), form.nome(), antigo));
            jdbc.sql("INSERT INTO produto_slug_antigo (slug, produto_id) VALUES (?, ?) ON CONFLICT (slug) DO UPDATE SET produto_id = EXCLUDED.produto_id")
                    .params(antigo, id).update();
            liberarSlugAntigo(p.getSlug());
        }
        preencher(p, form);
        return salvar(p);
    }

    /** Slug que voltou a ser de um produto deixa de ser redirecionamento (o produto atual vence). */
    private void liberarSlugAntigo(String slug) {
        jdbc.sql("DELETE FROM produto_slug_antigo WHERE slug = ?").param(slug).update();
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
        Produto salvo = produtos.saveAndFlush(p); // flush já incrementa a versão que volta para o painel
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
        String base = Slugs.de(nome, 110);
        if (base.isEmpty()) throw new CampoInvalidoException("slug", "informe um endereço válido");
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
