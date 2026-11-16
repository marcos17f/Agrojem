package br.com.agrojem.api.crm;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import java.time.Duration;
import java.time.Instant;

/** Uma campanha de WhatsApp. O disparo é feito aos poucos pelo agendador (anti-ban). */
@Entity
public class Campanha {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String titulo;

    @Column(columnDefinition = "text")
    private String texto;

    @Enumerated(EnumType.STRING)
    private StatusCampanha status = StatusCampanha.RASCUNHO;

    private int total;
    private int enviados;
    private Instant proximoEnvioEm;

    @Column(updatable = false)
    private Instant criadaEm;

    protected Campanha() {}

    public Campanha(String titulo, String texto, int total) {
        this.titulo = titulo;
        this.texto = texto;
        this.total = total;
        this.status = StatusCampanha.ENVIANDO;
        this.proximoEnvioEm = Instant.now();
    }

    @PrePersist
    void aoCriar() {
        criadaEm = Instant.now();
    }

    void contarEnviado() {
        enviados++;
    }

    void concluir() {
        status = StatusCampanha.CONCLUIDA;
        proximoEnvioEm = null;
    }

    void agendarProximo(Duration gap) {
        proximoEnvioEm = Instant.now().plus(gap);
    }

    public Long getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getTexto() { return texto; }
    public StatusCampanha getStatus() { return status; }
    public int getTotal() { return total; }
    public int getEnviados() { return enviados; }
    public Instant getCriadaEm() { return criadaEm; }
}
