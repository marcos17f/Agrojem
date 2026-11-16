package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import java.time.Instant;

/** Um compromisso da agenda: visita, entrega ou instalação de um cliente. */
@Entity
public class Compromisso {
    public enum Tipo { VISITA, ENTREGA, INSTALACAO, OUTRO }

    public enum Status { AGENDADO, FEITO, CANCELADO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    @ManyToOne
    @JoinColumn(name = "orcamento_id")
    private Orcamento orcamento;

    @ManyToOne
    @JoinColumn(name = "vendedor_id")
    private Usuario vendedor;

    @Enumerated(EnumType.STRING)
    private Tipo tipo;

    private Instant quando;

    private String observacao;

    @Enumerated(EnumType.STRING)
    private Status status = Status.AGENDADO;

    @Column(updatable = false)
    private Instant criadaEm;

    protected Compromisso() {}

    public Compromisso(Cliente cliente, Orcamento orcamento, Usuario vendedor, Tipo tipo, Instant quando, String observacao) {
        this.cliente = cliente;
        this.orcamento = orcamento;
        this.vendedor = vendedor;
        this.tipo = tipo;
        this.quando = quando;
        this.observacao = observacao;
    }

    @PrePersist
    void aoCriar() {
        criadaEm = Instant.now();
    }

    void mudar(Status novo) {
        this.status = novo;
    }

    public Long getId() { return id; }
    public Cliente getCliente() { return cliente; }
    public Orcamento getOrcamento() { return orcamento; }
    public Usuario getVendedor() { return vendedor; }
    public Tipo getTipo() { return tipo; }
    public Instant getQuando() { return quando; }
    public String getObservacao() { return observacao; }
    public Status getStatus() { return status; }
}
