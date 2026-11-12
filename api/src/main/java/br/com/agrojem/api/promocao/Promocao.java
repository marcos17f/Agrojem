package br.com.agrojem.api.promocao;

import br.com.agrojem.api.produto.Produto;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
public class Promocao {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Trava otimista (Angular: o "etag" que o back confere antes de gravar). */
    @Version
    private long versao;

    private String slug;
    private String titulo;
    private String descricao;
    private String banner;
    /** Condição em texto livre, ex.: "Kit com R$ 9.000 de desconto". */
    private String condicao;
    private LocalDate inicio;
    private LocalDate fim;
    private boolean ativa = true;

    // sem isso a ordem vinha de onde as linhas estão no disco
    @ManyToMany
    @OrderBy("ordem, id")
    @JoinTable(name = "promocao_produto",
            joinColumns = @JoinColumn(name = "promocao_id"),
            inverseJoinColumns = @JoinColumn(name = "produto_id"))
    private Set<Produto> produtos = new LinkedHashSet<>();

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

    /** agendada | vigente | encerrada | inativa — o que o painel mostra como "status". */
    public String status(LocalDate hoje) {
        if (!ativa) return "inativa";
        if (hoje.isBefore(inicio)) return "agendada";
        if (hoje.isAfter(fim)) return "encerrada";
        return "vigente";
    }

    public Long getId() { return id; }
    public long getVersao() { return versao; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getTitulo() { return titulo; }
    public void setTitulo(String titulo) { this.titulo = titulo; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getBanner() { return banner; }
    public void setBanner(String banner) { this.banner = banner; }
    public String getCondicao() { return condicao; }
    public void setCondicao(String condicao) { this.condicao = condicao; }
    public LocalDate getInicio() { return inicio; }
    public void setInicio(LocalDate inicio) { this.inicio = inicio; }
    public LocalDate getFim() { return fim; }
    public void setFim(LocalDate fim) { this.fim = fim; }
    public boolean isAtiva() { return ativa; }
    public void setAtiva(boolean ativa) { this.ativa = ativa; }
    public Set<Produto> getProdutos() { return produtos; }
}
