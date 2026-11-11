package br.com.agrojem.api.categoria;

import br.com.agrojem.api.crm.Frente;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.Instant;

@Entity
public class Categoria {
    @Id
    private String slug; // não muda depois de criada: é a chave usada nas URLs (?categoria=drones)

    private String nome;
    private String descricao;
    private int ordem;
    private boolean protegida;

    @Enumerated(EnumType.STRING)
    private Frente frente;
    private Instant atualizadoEm;

    protected Categoria() {}

    public Categoria(String slug) {
        this.slug = slug;
    }

    @PrePersist
    @PreUpdate
    void carimbar() {
        atualizadoEm = Instant.now();
    }

    public String getSlug() { return slug; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public int getOrdem() { return ordem; }
    public void setOrdem(int ordem) { this.ordem = ordem; }
    public boolean isProtegida() { return protegida; }
    public Frente getFrente() { return frente; }
    public void setFrente(Frente frente) { this.frente = frente; }
}
