package br.com.agrojem.api.auth;

import br.com.agrojem.api.comum.AppProps;
import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.UsuarioRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Quem pode o quê. Sessão sem estado: o JWT vai num cookie httpOnly (o JavaScript do navegador não consegue lê-lo).
 * CSRF desligado porque o cookie é SameSite=Lax (o navegador não o envia em POST vindo de outro site) e a API só aceita JSON.
 */
@Configuration
public class SegurancaConfig {
    static final String COOKIE = "agrojem_sessao";

    @Bean
    SecurityFilterChain filtros(HttpSecurity http, UsuarioRepository usuarios) throws Exception {
        return http
                .csrf(c -> c.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h.referrerPolicy(r -> r.policy(ReferrerPolicy.NO_REFERRER)))
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.GET, "/v1/ping", "/v1/produtos/**", "/v1/categorias", "/v1/promocoes/ativas", "/v1/loja", "/v1/redirecionamentos/**", "/imagens/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/v1/eventos/clique-whatsapp", "/v1/orcamentos", "/v1/auth/login", "/v1/auth/logout", "/v1/publico/whatsapp/webhook").permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**", "/v3/api-docs/**", "/docs", "/swagger-ui/**").permitAll()
                        .requestMatchers("/v1/admin/nav/**").hasAnyRole("ADMIN", "GERENTE", "VENDEDOR", "FINANCEIRO", "EDITOR")
                        .requestMatchers(HttpMethod.GET, "/v1/admin/loja").hasAnyRole("ADMIN", "GERENTE", "EDITOR") // GERENTE/EDITOR também lê (formulários usam o WhatsApp)
                        .requestMatchers("/v1/admin/usuarios/**", "/v1/admin/loja/**", "/v1/admin/crm/configuracao/**", "/v1/admin/whatsapp/**").hasRole("ADMIN")
                        .requestMatchers("/v1/admin/financeiro/**").hasAnyRole("ADMIN", "FINANCEIRO")
                        .requestMatchers("/v1/admin/metricas/**", "/v1/admin/metricas.csv").hasAnyRole("ADMIN", "GERENTE", "FINANCEIRO", "EDITOR")
                        .requestMatchers("/v1/admin/crm/campanhas/**").hasAnyRole("ADMIN", "GERENTE")
                        // CRM: funil, agenda, conversas, lembretes e clientes. Dono do card, carteira e frente são conferidos no serviço.
                        .requestMatchers("/v1/admin/crm/**").hasAnyRole("ADMIN", "GERENTE", "VENDEDOR")
                        // vendedor consulta o catálogo (montar orçamento), mas não edita
                        .requestMatchers(HttpMethod.GET, "/v1/admin/produtos/**", "/v1/admin/categorias/**", "/v1/admin/promocoes/**").hasAnyRole("ADMIN", "GERENTE", "EDITOR", "VENDEDOR")
                        .requestMatchers("/v1/auth/eu").hasAnyRole("ADMIN", "GERENTE", "VENDEDOR", "FINANCEIRO", "EDITOR")
                        .requestMatchers("/v1/admin/**").hasAnyRole("ADMIN", "GERENTE", "EDITOR")
                        .anyRequest().denyAll())
                .oauth2ResourceServer(o -> o
                        .bearerTokenResolver(tokenDoCookie())
                        .jwt(j -> j.jwtAuthenticationConverter(jwt -> {
                            // perfil e "ativo" vêm do banco a cada requisição: desativar alguém vale na hora
                            Usuario u = usuarios.findById(Long.valueOf(jwt.getSubject()))
                                    .filter(Usuario::isAtivo)
                                    // token anterior à última troca de senha não vale mais
                                    .filter(x -> jwt.getIssuedAt() != null && !jwt.getIssuedAt().isBefore(x.getSessaoDesde()))
                                    .orElseThrow(() -> new DisabledException("Sessão encerrada."));
                            return new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_" + u.getPerfil())), jwt.getSubject());
                        }))
                        .authenticationEntryPoint((req, res, e) -> erro(res, 401, "Faça login para continuar."))
                        .accessDeniedHandler((req, res, e) -> erro(res, 403, "Seu perfil não tem acesso a esta área.")))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> erro(res, 401, "Faça login para continuar."))
                        .accessDeniedHandler((req, res, ex) -> erro(res, 403, "Seu perfil não tem acesso a esta área.")))
                .build();
    }

    /** Lê o token do cookie da sessão; aceita também "Authorization: Bearer" (útil no Swagger e nos testes). */
    private static BearerTokenResolver tokenDoCookie() {
        DefaultBearerTokenResolver cabecalho = new DefaultBearerTokenResolver();
        return (HttpServletRequest req) -> {
            if (req.getCookies() != null) {
                return Arrays.stream(req.getCookies()).filter(c -> COOKIE.equals(c.getName())).map(Cookie::getValue)
                        .findFirst().orElseGet(() -> cabecalho.resolve(req));
            }
            return cabecalho.resolve(req);
        };
    }

    private static void erro(HttpServletResponse res, int status, String detalhe) throws IOException {
        res.setStatus(status);
        res.setContentType("application/problem+json;charset=UTF-8");
        res.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Acesso negado\",\"status\":" + status + ",\"detail\":\"" + detalhe + "\"}");
    }

    @Bean
    PasswordEncoder senhas() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    SecretKey chaveJwt(AppProps props) {
        byte[] bytes = props.jwtSegredo().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalStateException("JWT_SEGREDO precisa ter pelo menos 32 caracteres.");
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey chave) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(chave));
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey chave) {
        return NimbusJwtDecoder.withSecretKey(chave).macAlgorithm(MacAlgorithm.HS256).build();
    }

    /** CORS só para o domínio do site e localhost (lista em CORS_ORIGENS). */
    @Bean
    CorsConfigurationSource cors(AppProps props) {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOrigins(props.corsOrigens());
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
        c.setAllowedHeaders(List.of("Content-Type", "Authorization"));
        c.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/**", c);
        return fonte;
    }
}
