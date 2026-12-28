package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class AuthIT extends TesteIntegracao {

    @Test
    void cookieDeSessaoEhHttpOnlySecureLax() throws Exception {
        mvc.perform(post("/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ADMIN@teste.local\",\"senha\":\"senha-de-teste-123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("ADMIN"))
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.containsString("HttpOnly"),
                        org.hamcrest.Matchers.containsString("Secure"),
                        org.hamcrest.Matchers.containsString("SameSite=Lax"))));
    }

    @Test
    void pingEhPublicoENaoExigeSessao() throws Exception {
        mvc.perform(get("/v1/ping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }

    @Test
    void emailInexistenteRetorna401ComMesmaMensagem() throws Exception {
        mvc.perform(post("/v1/auth/login")
                        .with(r -> { r.setRemoteAddr("10.9.8.7"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nao-existe@teste.local\",\"senha\":\"qualquer-senha\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("E-mail ou senha incorretos."));
    }

    @Test
    void semSessaoNaoEntraNoAdmin() throws Exception {
        mvc.perform(get("/v1/admin/produtos")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Faça login para continuar."));
        mvc.perform(get("/v1/admin/produtos").cookie(new Cookie("agrojem_sessao", "token-falso"))).andExpect(status().isUnauthorized());
    }

    @Test
    void senhaErradaEBloqueioPorExcessoDeTentativas() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.9.9"); return r; }).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"admin@teste.local\",\"senha\":\"errada\"}"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("E-mail ou senha incorretos."));
        }
        mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.9.9"); return r; }).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@teste.local\",\"senha\":\"senha-de-teste-123\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void loginNaPropriaContaNaoZeraTentativasContraOutra() throws Exception {
        mvc.perform(post("/v1/admin/usuarios").cookie(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Vendedor\",\"email\":\"forca-bruta@teste.local\",\"senha\":\"senha-vendedor-1\",\"perfil\":\"VENDEDOR\",\"frentes\":[\"DRONES\"],\"ativo\":true}"))
                .andExpect(status().isCreated());
        String contraAdmin = "{\"email\":\"admin@teste.local\",\"senha\":\"chute\"}";
        for (int i = 0; i < 4; i++) {
            mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.7.7"); return r; }).contentType(MediaType.APPLICATION_JSON)
                    .content(contraAdmin)).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.7.7"); return r; }).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"forca-bruta@teste.local\",\"senha\":\"senha-vendedor-1\"}")).andExpect(status().isOk());
        mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.7.7"); return r; }).contentType(MediaType.APPLICATION_JSON)
                .content(contraAdmin)).andExpect(status().isUnauthorized());
        mvc.perform(post("/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.7.7"); return r; }).contentType(MediaType.APPLICATION_JSON)
                .content(contraAdmin)).andExpect(status().isTooManyRequests());
    }

    @Test
    void editorNaoGerenciaUsuariosELojaEPerdeAcessoAoSerDesativado() throws Exception {
        Cookie admin = admin();
        String criado = mvc.perform(post("/v1/admin/usuarios").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Editora\",\"email\":\"editora@teste.local\",\"senha\":\"senha-editora-1\",\"perfil\":\"EDITOR\",\"ativo\":true}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        assertThat(criado).doesNotContain("senha");
        int id = JsonPath.read(criado, "$.id");

        Cookie editor = login("editora@teste.local", "senha-editora-1");
        mvc.perform(get("/v1/admin/produtos").cookie(editor)).andExpect(status().isOk());
        mvc.perform(get("/v1/admin/loja").cookie(editor)).andExpect(status().isOk());
        mvc.perform(get("/v1/admin/usuarios").cookie(editor)).andExpect(status().isForbidden());
        mvc.perform(put("/v1/admin/loja").cookie(editor).contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());

        mvc.perform(put("/v1/admin/usuarios/" + id).cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Editora\",\"email\":\"editora@teste.local\",\"senha\":\"\",\"perfil\":\"EDITOR\",\"ativo\":false}"))
                .andExpect(status().isOk());
        mvc.perform(get("/v1/admin/produtos").cookie(editor)).andExpect(status().isUnauthorized()); // token ainda válido, usuário não
    }
}
