package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.time.Instant;

/** Linha do histórico do orçamento: quem, quando, de → para, valor e observação. Nunca é alterada. */
@Entity
public class OrcamentoEvento {
    public enum Tipo { CRIADO, STATUS, VALOR, RESPONSAVEL, ITENS, REABERTO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "orcamento_id")
    private Orcamento orcamento;

    /** null = o site ou uma rotina do sistema. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Enumerated(EnumType.STRING)
    private Tipo tipo;
    private String de;
    private String para;
    private BigDecimal valor;
    private String observacao;
    private Instant criadoEm = Instant.now();

    protected OrcamentoEvento() {}

    public OrcamentoEvento(Orcamento orcamento, Usuario usuario, Tipo tipo, String de, String para, BigDecimal valor, String observacao) {
        this.orcamento = orcamento;
        this.usuario = usuario;
        this.tipo = tipo;
        this.de = de;
        this.para = para;
        this.valor = valor;
        this.observacao = observacao;
    }

    public Usuario getUsuario() { return usuario; }
    public Tipo getTipo() { return tipo; }
    public String getDe() { return de; }
    public String getPara() { return para; }
    public BigDecimal getValor() { return valor; }
    public String getObservacao() { return observacao; }
    public Instant getCriadoEm() { return criadoEm; }
}
