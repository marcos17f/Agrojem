package br.com.agrojem.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base dos testes de integração: Postgres 16 de verdade (Testcontainers) com as migrações e o seed do Flyway.
 * O contexto Spring e o contêiner são compartilhados por todas as classes (sobem uma vez só).
 */
@SpringBootTest(properties = {
        "app.admin-inicial.email=admin@teste.local",
        "app.admin-inicial.senha=senha-de-teste-123",
        "app.site-url=http://localhost:1",
        "app.imagens.pasta-local=target/uploads-teste"})
@AutoConfigureMockMvc
@Import(TesteIntegracao.Containers.class)
public abstract class TesteIntegracao {

    @TestConfiguration(proxyBeanMethods = false)
    static class Containers {
        @Bean
        @ServiceConnection
        PostgreSQLContainer<?> postgres() {
            return new PostgreSQLContainer<>("postgres:16-alpine");
        }
    }

    @Autowired
    protected MockMvc mvc;

    /** Faz login e devolve o cookie da sessão (cada chamada usa um "IP" diferente para não esbarrar no rate limit). */
    protected Cookie login(String email, String senha) throws Exception {
        return mvc.perform(post("/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .with(r -> { r.setRemoteAddr("10.1.0." + (int) (Math.random() * 250)); return r; })
                        .content("{\"email\":\"" + email + "\",\"senha\":\"" + senha + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("agrojem_sessao");
    }

    protected Cookie admin() throws Exception {
        return login("admin@teste.local", "senha-de-teste-123");
    }
}
