package br.com.agrojem.api.crm;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import java.time.Instant;

/** Uma mensagem de WhatsApp de um cliente. entrada = recebida do cliente; senão, enviada pela loja. */
@Entity
public class MensagemWhatsapp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    private boolean entrada;

    @Column(columnDefinition = "text")
    private String texto;

    /** Id da mensagem no WhatsApp (entrada e saída, quando conhecido): evita gravar duas vezes a mesma mensagem. */
    private String waId;

    private boolean lida;

    @Column(updatable = false)
    private Instant criadaEm;

    protected MensagemWhatsapp() {}

    public MensagemWhatsapp(Cliente cliente, boolean entrada, String texto, String waId, boolean lida) {
        this.cliente = cliente;
        this.entrada = entrada;
        this.texto = texto;
        this.waId = waId;
        this.lida = lida;
    }

    @PrePersist
    void aoCriar() {
        criadaEm = Instant.now();
    }

    public Long getId() { return id; }
    public Cliente getCliente() { return cliente; }
    public boolean isEntrada() { return entrada; }
    public String getTexto() { return texto; }
    public Instant getCriadaEm() { return criadaEm; }
}
