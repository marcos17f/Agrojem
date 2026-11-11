package br.com.agrojem.api.crm;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.Instant;

/** Envio do carrinho pelo site. O id é o "Pedido nº" que o cliente vê; gera um orçamento por frente. */
@Entity
public class PedidoSite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    /** Hash dos itens: o mesmo carrinho reenviado em seguida (clique duplo) devolve o mesmo pedido. */
    private String assinatura;

    private Instant criadoEm = Instant.now();

    protected PedidoSite() {}

    public PedidoSite(Cliente cliente, String assinatura) {
        this.cliente = cliente;
        this.assinatura = assinatura;
    }

    public Long getId() { return id; }
    public Cliente getCliente() { return cliente; }
    public String getAssinatura() { return assinatura; }
    public Instant getCriadoEm() { return criadoEm; }
}
