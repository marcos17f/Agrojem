package br.com.agrojem.api.usuario;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import java.time.Instant;

@Entity
public class Usuario {
    /** ADMIN: tudo + usuários e loja. EDITOR: produtos, categorias e promoções. */
    public enum Perfil { ADMIN, EDITOR }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String email;
    private String senhaHash;

    @Enumerated(EnumType.STRING)
    private Perfil perfil;

    private boolean ativo = true;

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
    public Instant getSessaoDesde() { return sessaoDesde; }

    /** Derruba todas as sessões abertas deste usuário (o JWT guarda o "iat" em segundos). */
    public void encerrarSessoes() { sessaoDesde = agoraEmSegundos(); }

    private static Instant agoraEmSegundos() { return Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS); }
}
