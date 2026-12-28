package br.com.agrojem.api.auth;

import br.com.agrojem.api.comum.AppProps;
import br.com.agrojem.api.comum.Limitador;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import br.com.agrojem.api.usuario.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthController {
    public record LoginForm(
            @NotBlank(message = "informe o e-mail") @Size(max = 160) String email,
            @NotBlank(message = "informe a senha") @Size(max = 72) String senha) {}

    public record SessaoDto(Long id, String nome, String email, Perfil perfil, java.util.Set<br.com.agrojem.api.crm.Frente> frentes) {
        static SessaoDto de(Usuario u) {
            return new SessaoDto(u.getId(), u.getNome(), u.getEmail(), u.getPerfil(), java.util.Set.copyOf(u.getFrentes()));
        }
    }

    /**
     * Hash BCrypt (custo 12) pré-computado: compara mesmo quando o e-mail não existe, para o tempo de resposta não
     * entregar quem tem conta — sem desperdiçar CPU no boot (crítico em 0.1 vCPU do plano grátis).
     */
    private static final String HASH_FALSO = "$2a$12$R9h/cIPz0gi.URNNX3kh2Ozzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz";

    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final JwtEncoder jwt;
    private final Limitador limitador;
    private final Duration validade;

    AuthController(UsuarioRepository usuarios, PasswordEncoder senhas, JwtEncoder jwt, Limitador limitador, AppProps props) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.jwt = jwt;
        this.limitador = limitador;
        this.validade = Duration.ofHours(props.jwtHoras());
    }

    @PostMapping("/v1/auth/login")
    public ResponseEntity<SessaoDto> login(@Valid @RequestBody LoginForm form, HttpServletRequest req) {
        // por IP + e-mail: um login certo na própria conta não zera as tentativas contra a conta de outro
        String ip = limitador.ip(req) + "|" + form.email().trim().toLowerCase();
        limitador.verificar("login", ip, 5, Duration.ofMinutes(15));
        Optional<Usuario> achado = usuarios.findByEmailIgnoreCase(form.email().trim());
        boolean senhaOk = senhas.matches(form.senha(), achado.map(Usuario::getSenhaHash).orElse(HASH_FALSO));
        Usuario u = achado.filter(x -> senhaOk && x.isAtivo())
                .orElseThrow(() -> new RegraException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos."));
        limitador.limpar("login", ip);

        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(u.getId().toString())
                .issuedAt(agora)
                .expiresAt(agora.plus(validade))
                .claim("perfil", u.getPerfil().name())
                .build();
        String token = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie(token, validade).toString()).body(SessaoDto.de(u));
    }

    @PostMapping("/v1/auth/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString()).build();
    }

    @GetMapping("/v1/auth/eu")
    public SessaoDto eu(@AuthenticationPrincipal Jwt token) {
        return usuarios.findById(Long.valueOf(token.getSubject())).map(SessaoDto::de)
                .orElseThrow(() -> new RegraException(HttpStatus.UNAUTHORIZED, "Sessão inválida."));
    }

    private static ResponseCookie cookie(String valor, Duration duracao) {
        return ResponseCookie.from(SegurancaConfig.COOKIE, valor)
                .httpOnly(true).secure(true).sameSite("Lax").path("/").maxAge(duracao).build();
    }
}
