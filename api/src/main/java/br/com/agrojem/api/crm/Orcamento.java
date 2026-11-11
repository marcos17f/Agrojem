package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.BatchSize;

/**
 * Oportunidade de venda (card do funil). As mudanças de status passam pelo {@link Funil} (regras) e pelo
 * OrcamentoService (permissões e histórico): aqui só ficam os dados e os "setters" de cada etapa.
 */
@Entity
@BatchSize(size = 50)
public class Orcamento {
    /** Item com o nome do produto na época do pedido; slug null = item avulso lançado no painel. */
    @Embeddable
    public record Item(String produtoSlug, String produtoNome, int quantidade) {}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private long versao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id")
    private PedidoSite pedido;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    @Enumerated(EnumType.STRING)
    private Frente frente;

    @Enumerated(EnumType.STRING)
    private Origem origem;

    @Enumerated(EnumType.STRING)
    private StatusOrcamento status = StatusOrcamento.NOVO;
    private Instant statusDesde = Instant.now();
    @Enumerated(EnumType.STRING)
    private StatusOrcamento statusAntesDeFechar;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendedor_id")
    private Usuario vendedor;
    private Instant primeiraRespostaEm;

    private String observacao;

    @ElementCollection
    @CollectionTable(name = "orcamento_item", joinColumns = @JoinColumn(name = "orcamento_id"))
    @OrderColumn(name = "ordem")
    @BatchSize(size = 50)
    private List<Item> itens = new ArrayList<>();

    private BigDecimal valorProposta;
    private LocalDate validadeProposta;
    private Instant propostaEm;

    private BigDecimal valorFinal;
    @Enumerated(EnumType.STRING)
    private FormaPagamento formaPagamento;
    private LocalDate entregaPrevista;
    private Instant fechadoEm;

    @Enumerated(EnumType.STRING)
    private MotivoPerda motivoPerda;
    private String motivoPerdaTexto;

    private boolean arquivado;

    @Column(updatable = false)
    private Instant criadoEm;
    private Instant atualizadoEm;

    protected Orcamento() {}

    public Orcamento(Cliente cliente, Frente frente, Origem origem, PedidoSite pedido) {
        this.cliente = cliente;
        this.frente = frente;
        this.origem = origem;
        this.pedido = pedido;
    }

    @PrePersist
    void aoCriar() {
        criadoEm = atualizadoEm = Instant.now();
    }

    @PreUpdate
    void aoAlterar() {
        atualizadoEm = Instant.now();
    }

    void mudarStatus(StatusOrcamento novo) {
        if (!novo.aberto() && status.aberto()) statusAntesDeFechar = status;
        status = novo;
        statusDesde = Instant.now();
    }

    void proposta(BigDecimal valor, LocalDate validade) {
        valorProposta = valor;
        validadeProposta = validade;
        propostaEm = Instant.now();
    }

    void ganho(BigDecimal valor, FormaPagamento forma, LocalDate entrega) {
        valorFinal = valor;
        formaPagamento = forma;
        entregaPrevista = entrega;
        fechadoEm = Instant.now();
    }

    void perdido(MotivoPerda motivo, String texto) {
        motivoPerda = motivo;
        motivoPerdaTexto = texto;
        fechadoEm = Instant.now();
    }

    /** Reabrir: volta para onde estava antes de fechar e limpa os dados do fechamento. */
    void reabrir() {
        StatusOrcamento volta = statusAntesDeFechar == null ? StatusOrcamento.NOVO : statusAntesDeFechar;
        valorFinal = null;
        formaPagamento = null;
        entregaPrevista = null;
        motivoPerda = null;
        motivoPerdaTexto = null;
        fechadoEm = null;
        statusAntesDeFechar = null;
        status = volta;
        statusDesde = Instant.now();
    }

    void responsavel(Usuario vendedor) {
        this.vendedor = vendedor;
    }

    void primeiraResposta() {
        if (primeiraRespostaEm == null) primeiraRespostaEm = Instant.now();
    }

    void devolverParaFila() {
        vendedor = null;
        primeiraRespostaEm = null;
    }

    void itens(List<Item> novos) {
        itens.clear();
        itens.addAll(novos);
    }

    void observacao(String texto) {
        observacao = texto;
    }

    void arquivar() {
        arquivado = true;
    }

    public Long getId() { return id; }
    public long getVersao() { return versao; }
    public PedidoSite getPedido() { return pedido; }
    public Cliente getCliente() { return cliente; }
    public Frente getFrente() { return frente; }
    public Origem getOrigem() { return origem; }
    public StatusOrcamento getStatus() { return status; }
    public Instant getStatusDesde() { return statusDesde; }
    public Usuario getVendedor() { return vendedor; }
    public Instant getPrimeiraRespostaEm() { return primeiraRespostaEm; }
    public String getObservacao() { return observacao; }
    public List<Item> getItens() { return itens; }
    public BigDecimal getValorProposta() { return valorProposta; }
    public LocalDate getValidadeProposta() { return validadeProposta; }
    public Instant getPropostaEm() { return propostaEm; }
    public BigDecimal getValorFinal() { return valorFinal; }
    public FormaPagamento getFormaPagamento() { return formaPagamento; }
    public LocalDate getEntregaPrevista() { return entregaPrevista; }
    public Instant getFechadoEm() { return fechadoEm; }
    public MotivoPerda getMotivoPerda() { return motivoPerda; }
    public String getMotivoPerdaTexto() { return motivoPerdaTexto; }
    public boolean isArquivado() { return arquivado; }
    public Instant getCriadoEm() { return criadoEm; }
}
