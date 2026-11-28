package br.com.agrojem.api.usuario;

import br.com.agrojem.api.crm.Frente;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;

@Entity
public class Usuario {
    /** ADMIN: tudo. GERENTE: operação, marketing, catálogo e relatórios. VENDEDOR: CRM e leitura de catálogo. FINANCEIRO: financeiro e relatórios. EDITOR: catálogo, marketing e relatórios. */
    public enum Perfil { ADMIN, GERENTE, VENDEDOR, FINANCEIRO, EDITOR }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String email;
    private String senhaHash;

    @Enumerated(EnumType.STRING)
    private Perfil perfil;

    private boolean ativo = true;

    /** Frentes que o vendedor atende (EAGER: conjunto pequeno, lido fora de transação na sessão; @BatchSize evita N+1). */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "usuario_frente", joinColumns = @JoinColumn(name = "usuario_id"))
    @Column(name = "frente")
    @Enumerated(EnumType.STRING)
    @BatchSize(size = 50)
    private Set<Frente> frentes = EnumSet.noneOf(Frente.class);

    /** Tokens emitidos antes disso não valem mais (troca de senha/perfil, desativação). */
    private Instant sessaoDesde = agoraEmSegundos();

    @Column(updatable = false)
    private Instant criadoEm;

    @PrePersist
    void aoCriar() {
        criadoEm = Instant.now();
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getSenhaHash() { return senhaHash; }
    public void setSenhaHash(String senhaHash) { this.senhaHash = senhaHash; }
    public Perfil getPerfil() { return perfil; }
    public void setPerfil(Perfil perfil) { this.perfil = perfil; }
    public boolean isAtivo() { return ativo; }
    public void setAtivo(boolean ativo) { this.ativo = ativo; }
    public Instant getCriadoEm() { return criadoEm; }
    public Set<Frente> getFrentes() { return frentes; }
    public void setFrentes(Set<Frente> frentes) { this.frentes.clear(); this.frentes.addAll(frentes); }
    public boolean atende(Frente frente) { return frentes.contains(frente); }
    public Instant getSessaoDesde() { return sessaoDesde; }

    /** Derruba todas as sessões abertas deste usuário (o JWT guarda o "iat" em segundos). */
    public void encerrarSessoes() { sessaoDesde = agoraEmSegundos(); }

    private static Instant agoraEmSegundos() { return Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS); }
}
