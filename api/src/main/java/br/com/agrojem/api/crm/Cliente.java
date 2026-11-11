package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Produtor ou empresa. Um por WhatsApp (normalizado). Nunca apagado: arquivado. */
@Entity
public class Cliente {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private long versao;

    private String nome;
    private String whatsapp;
    private String cidade;
    private String uf;
    private String fazendas;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<Cultura> culturas = new ArrayList<>();

    private BigDecimal areaHa;

    @Enumerated(EnumType.STRING)
    private Origem origem;

    /** Carteira: vendedor responsável. null = sem dono (orçamento novo cai na fila da frente). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendedor_id")
    private Usuario vendedor;

    private boolean aceitaPromocoes;
    private Instant consentimentoEm;
    private String consentimentoCanal;

    private boolean arquivado;
    private Instant anonimizadoEm;

    @Column(updatable = false)
    private Instant criadoEm;
    private Instant atualizadoEm;

    protected Cliente() {}

    public Cliente(String nome, String whatsapp, String cidade, Origem origem) {
        this.nome = nome;
        this.whatsapp = whatsapp;
        this.cidade = cidade;
        this.origem = origem;
    }

    @PrePersist
    void aoCriar() {
        criadoEm = atualizadoEm = Instant.now();
    }

    @PreUpdate
    void aoAlterar() {
        atualizadoEm = Instant.now();
    }

    /** Aceite de promoções (LGPD): só vale com data e canal. Desmarcar apaga o aceite. */
    public void consentimento(boolean aceita, String canal) {
        if (aceita == aceitaPromocoes) return;
        aceitaPromocoes = aceita;
        consentimentoEm = aceita ? Instant.now() : null;
        consentimentoCanal = aceita ? canal : null;
    }

    /** Retenção (LGPD): o registro continua para as métricas, mas sem nome nem número reais. */
    public void anonimizar() {
        nome = "Cliente anonimizado";
        whatsapp = "55" + String.format("%011d", id); // único e fora de qualquer DDD real (começa com 00)
        cidade = "-";
        uf = null;
        fazendas = null;
        consentimento(false, null);
        arquivado = true;
        anonimizadoEm = Instant.now();
    }

    public Long getId() { return id; }
    public long getVersao() { return versao; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getWhatsapp() { return whatsapp; }
    public void setWhatsapp(String whatsapp) { this.whatsapp = whatsapp; }
    public String getCidade() { return cidade; }
    public void setCidade(String cidade) { this.cidade = cidade; }
    public String getUf() { return uf; }
    public void setUf(String uf) { this.uf = uf; }
    public String getFazendas() { return fazendas; }
    public void setFazendas(String fazendas) { this.fazendas = fazendas; }
    public List<Cultura> getCulturas() { return culturas; }
    public void setCulturas(List<Cultura> culturas) { this.culturas = new ArrayList<>(culturas); }
    public BigDecimal getAreaHa() { return areaHa; }
    public void setAreaHa(BigDecimal areaHa) { this.areaHa = areaHa; }
    public Origem getOrigem() { return origem; }
    public void setOrigem(Origem origem) { this.origem = origem; }
    public Usuario getVendedor() { return vendedor; }
    public void setVendedor(Usuario vendedor) { this.vendedor = vendedor; }
    public boolean isAceitaPromocoes() { return aceitaPromocoes; }
    public Instant getConsentimentoEm() { return consentimentoEm; }
    public String getConsentimentoCanal() { return consentimentoCanal; }
    public boolean isArquivado() { return arquivado; }
    public void setArquivado(boolean arquivado) { this.arquivado = arquivado; }
    public Instant getCriadoEm() { return criadoEm; }
}
