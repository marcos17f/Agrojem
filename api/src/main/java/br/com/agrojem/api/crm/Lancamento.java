package br.com.agrojem.api.crm;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/** Uma despesa do caixa. A receita não é lançada aqui: vem das vendas ganhas. */
@Entity
public class Lancamento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String descricao;
    private BigDecimal valor;

    @Enumerated(EnumType.STRING)
    private TipoLancamento tipo;

    private LocalDate data;

    @Column(updatable = false)
    private Instant criadaEm;

    protected Lancamento() {}

    public Lancamento(String descricao, BigDecimal valor, TipoLancamento tipo, LocalDate data) {
        this.descricao = descricao;
        this.valor = valor;
        this.tipo = tipo;
        this.data = data;
    }

    @PrePersist
    void aoCriar() {
        criadaEm = Instant.now();
    }

    public Long getId() { return id; }
    public String getDescricao() { return descricao; }
    public BigDecimal getValor() { return valor; }
    public TipoLancamento getTipo() { return tipo; }
    public LocalDate getData() { return data; }
}
