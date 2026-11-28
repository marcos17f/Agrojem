package br.com.agrojem.api.crm;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.Instant;

/** Um cliente numa campanha. enviada_em nulo = ainda na fila. */
@Entity
public class CampanhaDestinatario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "campanha_id")
    private Campanha campanha;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    private Instant enviadaEm;
    private String erro;

    protected CampanhaDestinatario() {}

    public CampanhaDestinatario(Campanha campanha, Cliente cliente) {
        this.campanha = campanha;
        this.cliente = cliente;
    }

    void enviada() {
        enviadaEm = Instant.now();
        erro = null;
    }

    void falhar(String motivo) {
        enviadaEm = Instant.now(); // sai da fila mesmo falhando (não trava a campanha)
        erro = motivo == null ? "falha" : motivo.substring(0, Math.min(200, motivo.length()));
    }

    public Long getId() { return id; }
    public Cliente getCliente() { return cliente; }
}
