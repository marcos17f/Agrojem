package br.com.agrojem.api.usuario;

import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.Frente;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Só ADMIN (regra no SegurancaConfig). Sem DELETE: usuário é desativado. */
@RestController
@Transactional
public class UsuarioController {
    public record UsuarioDto(Long id, String nome, String email, Perfil perfil, Set<Frente> frentes, boolean ativo, Instant criadoEm) {
        static UsuarioDto de(Usuario u) {
            return new UsuarioDto(u.getId(), u.getNome(), u.getEmail(), u.getPerfil(), Set.copyOf(u.getFrentes()), u.isAtivo(), u.getCriadoEm());
        }
    }

    /** Senha obrigatória na criação; na edição, vazia = mantém a atual. */
    public record UsuarioForm(
            @NotBlank(message = "informe o nome") @Size(max = 100) String nome,
            @NotBlank(message = "informe o e-mail") @Email(message = "e-mail inválido") @Size(max = 160) String email,
            @Size(max = 72, message = "no máximo 72 caracteres") String senha,
            @NotNull(message = "escolha o perfil") Perfil perfil,
            /** Obrigatório para VENDEDOR: as filas de orçamento que ele atende. */
            Set<@NotNull Frente> frentes,
            boolean ativo) {}

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;

    UsuarioController(UsuarioRepository usuarios, PasswordEncoder senhas) {
        this.usuarios = usuarios;
        this.senhas = senhas;
    }

    @GetMapping("/v1/admin/usuarios")
    @Transactional(readOnly = true)
    public List<UsuarioDto> listar() {
        return usuarios.findAllByOrderByNomeAsc().stream().map(UsuarioDto::de).toList();
    }

    @PostMapping("/v1/admin/usuarios")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioDto criar(@Valid @RequestBody UsuarioForm form) {
        if (form.senha() == null || form.senha().isBlank() || form.senha().length() < 10) {
            throw new RegraException(HttpStatus.BAD_REQUEST, "A senha precisa ter pelo menos 10 caracteres.");
        }
        String email = form.email().trim();
        if (usuarios.existsByEmailIgnoreCase(email)) throw new RegraException(HttpStatus.CONFLICT, "Já existe um usuário com esse e-mail.");
        Usuario u = new Usuario();
        preencher(u, form);
        return UsuarioDto.de(usuarios.save(u));
    }

    @PutMapping("/v1/admin/usuarios/{id}")
    public UsuarioDto editar(@PathVariable long id, @Valid @RequestBody UsuarioForm form) {
        Usuario u = usuarios.findById(id).orElseThrow(() -> new NaoEncontradoException("Usuário não encontrado."));
        String email = form.email().trim();
        if (!u.getEmail().equalsIgnoreCase(email) && usuarios.existsByEmailIgnoreCase(email)) {
            throw new RegraException(HttpStatus.CONFLICT, "Já existe um usuário com esse e-mail.");
        }
        boolean deixaDeSerAdminAtivo = u.getPerfil() == Perfil.ADMIN && u.isAtivo() && (form.perfil() != Perfil.ADMIN || !form.ativo());
        if (deixaDeSerAdminAtivo && usuarios.travarAdminsAtivos().size() <= 1) {
            throw new RegraException(HttpStatus.CONFLICT, "Precisa existir pelo menos um administrador ativo.");
        }
        if (form.senha() != null && !form.senha().isEmpty() && (form.senha().isBlank() || form.senha().length() < 10)) {
            throw new RegraException(HttpStatus.BAD_REQUEST, "A senha precisa ter pelo menos 10 caracteres.");
        }
        boolean encerrar = (u.isAtivo() && !form.ativo()) || u.getPerfil() != form.perfil();
        preencher(u, form);
        if (encerrar) u.encerrarSessoes(); // desativação ou troca de perfil invalida tokens antigos mesmo após reativar
        return UsuarioDto.de(u);
    }

    private void preencher(Usuario u, UsuarioForm f) {
        u.setNome(f.nome().trim());
        u.setEmail(f.email().trim().toLowerCase());
        u.setPerfil(f.perfil());
        u.setAtivo(f.ativo());
        Set<Frente> frentes = f.frentes() == null ? Set.of() : f.frentes();
        if (f.perfil() == Perfil.VENDEDOR && frentes.isEmpty()) {
            throw new RegraException(HttpStatus.BAD_REQUEST, "Escolha pelo menos uma frente para o vendedor.");
        }
        u.setFrentes(f.perfil() == Perfil.EDITOR || f.perfil() == Perfil.FINANCEIRO ? Set.of() : frentes); // editor e financeiro não atendem orçamentos
        if (f.senha() != null && !f.senha().isEmpty()) {
            u.setSenhaHash(senhas.encode(f.senha()));
            u.encerrarSessoes(); // senha nova derruba quem estava logado com a antiga (ex.: senha vazada)
        }
    }
}
