package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.agrojem.api.comum.AppProps;
import br.com.agrojem.api.evento.RetencaoCliques;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Regras de consistência de longo prazo: edição simultânea, endereços antigos, sessões, último admin, retenção. */
class ConsistenciaIT extends TesteIntegracao {

    @Autowired
    JdbcClient jdbc;

    @Autowired
    RetencaoCliques retencao;

    private static String produto(String nome, String slug, Object versao) {
        return """
                {"slug":"%s","nome":"%s","categoria":"irrigacao","divisao":"multigraos","marca":"Teste",
                 "resumo":"Resumo","descricao":"Descrição","destaques":[],"icone":"aspersor","fotos":[],"destaque":false,"versao":%s}
                """.formatted(slug, nome, versao);
    }

    private String json(org.springframework.test.web.servlet.RequestBuilder r) throws Exception {
        return mvc.perform(r).andReturn().getResponse().getContentAsString();
    }

    @Test
    void segundaPessoaComVersaoVelhaRecebeConflitoEmVezDeApagarOTrabalhoDaPrimeira() throws Exception {
        Cookie s = admin();
        String criado = mvc.perform(post("/v1/admin/produtos").cookie(s).contentType(MediaType.APPLICATION_JSON).content(produto("Trava Otimista", "", null)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.versao").value(0)).andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(criado, "$.id");

        // as duas abriram a versão 0; a primeira salva e a versão sobe
        mvc.perform(put("/v1/admin/produtos/" + id).cookie(s).contentType(MediaType.APPLICATION_JSON).content(produto("Trava Otimista A", "trava-otimista", 0)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.versao").value(1));
        // a segunda ainda está com a versão 0
        mvc.perform(put("/v1/admin/produtos/" + id).cookie(s).contentType(MediaType.APPLICATION_JSON).content(produto("Trava Otimista B", "trava-otimista", 0)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail", containsString("Outra pessoa salvou")));
        mvc.perform(get("/v1/produtos/trava-otimista")).andExpect(jsonPath("$.nome").value("Trava Otimista A"));

        String loja = json(get("/v1/admin/loja").cookie(s));
        int versaoLoja = JsonPath.read(loja, "$.versao");
        mvc.perform(put("/v1/admin/loja").cookie(s).contentType(MediaType.APPLICATION_JSON)
                        .content(loja.replace("\"versao\":" + versaoLoja, "\"versao\":" + (versaoLoja + 5))))
                .andExpect(status().isConflict());
    }

    @Test
    void slugTrocadoViraRedirecionamentoEQuemRetomaOSlugVence() throws Exception {
        Cookie s = admin();
        int id = JsonPath.read(json(post("/v1/admin/produtos").cookie(s).contentType(MediaType.APPLICATION_JSON)
                .content(produto("Bomba Antiga", "bomba-antiga", null))), "$.id");
        mvc.perform(put("/v1/admin/produtos/" + id).cookie(s).contentType(MediaType.APPLICATION_JSON).content(produto("Bomba Nova", "bomba-nova", null)))
                .andExpect(status().isOk());
        mvc.perform(get("/v1/redirecionamentos/produtos")).andExpect(status().isOk())
                .andExpect(jsonPath("$['bomba-antiga']").value("bomba-nova"));

        // um produto novo com o endereço antigo passa a ser o dono dele
        mvc.perform(post("/v1/admin/produtos").cookie(s).contentType(MediaType.APPLICATION_JSON).content(produto("Outra Bomba", "bomba-antiga", null)))
                .andExpect(status().isCreated());
        mvc.perform(get("/v1/redirecionamentos/produtos")).andExpect(jsonPath("$['bomba-antiga']").doesNotExist());
    }

    @Test
    void senhaNovaDerrubaSessoesAbertas() throws Exception {
        Cookie admin = admin();
        int id = JsonPath.read(json(post("/v1/admin/usuarios").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"Vendedor\",\"email\":\"vendedor@teste.local\",\"senha\":\"senha-vendedor-1\",\"perfil\":\"EDITOR\",\"ativo\":true}")), "$.id");
        Thread.sleep(1100); // o JWT guarda o horário em segundos
        Cookie antiga = login("vendedor@teste.local", "senha-vendedor-1");
        mvc.perform(get("/v1/admin/produtos").cookie(antiga)).andExpect(status().isOk());

        Thread.sleep(1100);
        mvc.perform(put("/v1/admin/usuarios/" + id).cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Vendedor\",\"email\":\"vendedor@teste.local\",\"senha\":\"senha-nova-12345\",\"perfil\":\"EDITOR\",\"ativo\":true}"))
                .andExpect(status().isOk());

        mvc.perform(get("/v1/admin/produtos").cookie(antiga)).andExpect(status().isUnauthorized());
        mvc.perform(get("/v1/admin/produtos").cookie(login("vendedor@teste.local", "senha-nova-12345"))).andExpect(status().isOk());
    }

    @Test
    void unicoAdministradorAtivoNaoPodeSerDesativado() throws Exception {
        Cookie s = admin();
        long id = jdbc.sql("SELECT id FROM usuario WHERE email = 'admin@teste.local'").query(Long.class).single();
        long admins = jdbc.sql("SELECT count(*) FROM usuario WHERE perfil = 'ADMIN' AND ativo").query(Long.class).single();
        assertThat(admins).isEqualTo(1);
        mvc.perform(put("/v1/admin/usuarios/" + id).cookie(s).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Admin\",\"email\":\"admin@teste.local\",\"senha\":\"\",\"perfil\":\"EDITOR\",\"ativo\":true}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Precisa existir pelo menos um administrador ativo."));
    }

    @Test
    void bancoRecusaEmailRepetidoComMaiusculasEWhatsappInvalido() {
        assertThatThrownBy(() -> jdbc.sql("INSERT INTO usuario (nome, email, senha_hash, perfil) VALUES ('X', 'ADMIN@TESTE.LOCAL', 'x', 'EDITOR')").update())
                .hasMessageContaining("ux_usuario_email_minusculo");
        assertThatThrownBy(() -> jdbc.sql("UPDATE loja SET whatsapp = '123'").update())
                .hasMessageContaining("ck_loja_whatsapp");
    }

    @Test
    void cliquesComMaisDe400DiasSaoApagados() {
        jdbc.sql("INSERT INTO evento_clique (ocorrido_em, origem) VALUES (now() - interval '401 days', 'pagina'), (now() - interval '10 days', 'pagina')").update();
        assertThat(retencao.apagarAntigos()).isGreaterThanOrEqualTo(1);
        assertThat(jdbc.sql("SELECT count(*) FROM evento_clique WHERE ocorrido_em < now() - interval '400 days'").query(Long.class).single()).isZero();
        assertThat(jdbc.sql("SELECT count(*) FROM evento_clique WHERE ocorrido_em > now() - interval '11 days'").query(Long.class).single()).isPositive();
    }

    @Test
    void producaoNaoSobeComSegredosDeExemplo() {
        assertThatThrownBy(() -> new AppProps("https://agrojem.com.br", "troque-em-producao", List.of(), "dev-segredo-com-pelo-menos-32-caracteres!!", 8, "dev-x", null, null))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new AppProps("https://agrojem.com.br", "x".repeat(40), List.of(), "PENDENTE-gerar-com-openssl-rand-hex-32", 8, "x".repeat(40), null, null))
                .isInstanceOf(IllegalStateException.class); // valor do .env.example
        String forte = "x".repeat(40);
        new AppProps("https://agrojem.com.br", forte, List.of(), forte, 8, forte, null, null); // não lança
    }
}
