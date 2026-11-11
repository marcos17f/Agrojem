package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.Instant;

/** Registro de troca do vendedor responsável por um cliente (quem, quando, de quem, para quem). */
@Entity
public class CarteiraTransferencia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "de_id")
    private Usuario de;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "para_id")
    private Usuario para;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    private Instant criadoEm = Instant.now();

    protected CarteiraTransferencia() {}

    public CarteiraTransferencia(Cliente cliente, Usuario de, Usuario para, Usuario usuario) {
        this.cliente = cliente;
        this.de = de;
        this.para = para;
        this.usuario = usuario;
    }

    public Usuario getDe() { return de; }
    public Usuario getPara() { return para; }
    public Usuario getUsuario() { return usuario; }
    public Instant getCriadoEm() { return criadoEm; }
}
