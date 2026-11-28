package br.com.agrojem.api.produto;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Mesmo formato do tipo Produto do site (src/lib/produtos.ts). Campos ricos ficam em JSONB. */
@Entity
public class Produto {

    public record Especificacao(
            @NotBlank(message = "informe o rótulo") @Size(max = 60) String rotulo,
            @NotBlank(message = "informe o valor") @Size(max = 80) String valor) {}

    public record Credito(String autor, String licenca, String fonte) {}

    public record Video(String src, String poster) {}

    @Embeddable
    public record Foto(
            @NotBlank(message = "foto sem endereço")
            @Pattern(regexp = "^(/[^/]|https://).+", message = "endereço de foto inválido") @Size(max = 500) String url,
            @NotBlank(message = "descreva a foto (texto alternativo)") @Size(max = 200, message = "no máximo 200 caracteres") String alt) {}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Trava otimista (Angular: o "etag" que o back confere antes de gravar). */
    @Version
    private long versao;

    private String slug;
    private String nome;
    private String categoriaSlug;
    private String divisao;
    private String marca;
    private String resumo;
    private String descricao;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> destaques = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    private List<Especificacao> especificacoes;

    @JdbcTypeCode(SqlTypes.JSON)
    private Credito credito;

    private String heroImagem;

    @JdbcTypeCode(SqlTypes.JSON)
    private Video video;

    /** Conteúdo da página "vitrine" dos drones: preservado do seed, não é editado no painel. */
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> vitrine;

    private String icone;
    private String selo;
    private String metaTitulo;
    private String metaDescricao;
    private boolean ativo = true;
    private boolean destaque;
    private int ordem;

    @ElementCollection
    @CollectionTable(name = "produto_foto", joinColumns = @JoinColumn(name = "produto_id"))
    @OrderColumn(name = "ordem")
    private List<Foto> fotos = new ArrayList<>();

    @Column(updatable = false)
    private Instant criadoEm;
    private Instant atualizadoEm;

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
        atualizadoEm = criadoEm;
    }

    @PreUpdate
    void aoAtualizar() {
        atualizadoEm = Instant.now();
    }

    /** Cópia para o botão "Duplicar": nasce inativa para não aparecer no site antes de revisada. */
    Produto copia(String novoSlug, int novaOrdem) {
        Produto p = new Produto();
        p.slug = novoSlug;
        String sufixo = " (cópia)";
        p.nome = (nome.length() + sufixo.length() <= 120 ? nome : nome.substring(0, 120 - sufixo.length()).trim()) + sufixo;
        p.categoriaSlug = categoriaSlug;
        p.divisao = divisao;
        p.marca = marca;
        p.resumo = resumo;
        p.descricao = descricao;
        p.destaques = new ArrayList<>(destaques);
        p.especificacoes = especificacoes == null ? null : new ArrayList<>(especificacoes);
        p.credito = credito;
        p.heroImagem = heroImagem;
        p.video = video;
        p.vitrine = vitrine;
        p.icone = icone;
        p.selo = selo;
        p.metaTitulo = metaTitulo;
        p.metaDescricao = metaDescricao;
        p.ativo = false;
        p.ordem = novaOrdem;
        p.fotos = new ArrayList<>(fotos);
        return p;
    }

    public Long getId() { return id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getCategoriaSlug() { return categoriaSlug; }
    public void setCategoriaSlug(String categoriaSlug) { this.categoriaSlug = categoriaSlug; }
    public String getDivisao() { return divisao; }
    public void setDivisao(String divisao) { this.divisao = divisao; }
    public String getMarca() { return marca; }
    public void setMarca(String marca) { this.marca = marca; }
    public String getResumo() { return resumo; }
    public void setResumo(String resumo) { this.resumo = resumo; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public List<String> getDestaques() { return destaques; }
    public void setDestaques(List<String> destaques) { this.destaques = destaques; }
    public List<Especificacao> getEspecificacoes() { return especificacoes; }
    public void setEspecificacoes(List<Especificacao> especificacoes) { this.especificacoes = especificacoes; }
    public Credito getCredito() { return credito; }
    public String getHeroImagem() { return heroImagem; }
    public Video getVideo() { return video; }
    public Map<String, Object> getVitrine() { return vitrine; }
    public String getIcone() { return icone; }
    public void setIcone(String icone) { this.icone = icone; }
    public String getSelo() { return selo; }
    public void setSelo(String selo) { this.selo = selo; }
    public String getMetaTitulo() { return metaTitulo; }
    public void setMetaTitulo(String metaTitulo) { this.metaTitulo = metaTitulo; }
    public String getMetaDescricao() { return metaDescricao; }
    public void setMetaDescricao(String metaDescricao) { this.metaDescricao = metaDescricao; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public boolean isDestaque() { return destaque; }
    public void setDestaque(boolean destaque) { this.destaque = destaque; }
    public int getOrdem() { return ordem; }
    public void setOrdem(int ordem) { this.ordem = ordem; }
    public List<Foto> getFotos() { return fotos; }
    public Instant getAtualizadoEm() { return atualizadoEm; }
    public long getVersao() { return versao; }
}
