package br.com.agrojem.api;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.agrojem.api.promocao.PromocaoService;
import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;

class PromocaoIT extends TesteIntegracao {
    @Autowired
    PromocaoService servico;

    @Autowired
    JdbcClient db;

    private static final LocalDate HOJE = LocalDate.now(ZoneId.of("America/Fortaleza"));

    private static String form(String titulo, LocalDate inicio, LocalDate fim) {
        return """
                {"titulo":"%s","descricao":"Oferta de teste","condicao":"Kit com R$ 9.000 de desconto",
                 "inicio":"%s","fim":"%s","ativa":true,"produtos":["dji-agras-t100","dji-agras-t55"]}
                """.formatted(titulo, inicio, fim);
    }

    @Test
    void soAparecemAsVigentes() throws Exception {
        Cookie sessao = admin();
        mvc.perform(post("/v1/admin/promocoes").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Kit T100 safra", HOJE, HOJE.plusDays(10))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("kit-t100-safra"))
                .andExpect(jsonPath("$.status").value("vigente"))
                .andExpect(jsonPath("$.produtos[0]").value("dji-agras-t100"));
        mvc.perform(post("/v1/admin/promocoes").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Futura", HOJE.plusDays(5), HOJE.plusDays(10))))
                .andExpect(jsonPath("$.status").value("agendada"));

        mvc.perform(get("/v1/promocoes/ativas"))
                .andExpect(jsonPath("$[*].slug", hasItem("kit-t100-safra")))
                .andExpect(jsonPath("$[*].slug", not(hasItem("futura"))));
    }

    @Test
    void fimAntesDoInicioEProdutoInexistenteSaoRecusados() throws Exception {
        Cookie sessao = admin();
        mvc.perform(post("/v1/admin/promocoes").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Errada", HOJE, HOJE.minusDays(1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("O fim da promoção não pode ser antes do início."));
        mvc.perform(post("/v1/admin/promocoes").cookie(sessao).contentType(MediaType.APPLICATION_JSON)
                        .content(form("Errada", HOJE, HOJE).replace("dji-agras-t55", "nao-existe")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void jobDiarioDesativaAsVencidas() throws Exception {
        // promoção vencida ontem, ainda marcada como ativa (inserida direto: o painel não deixaria criar assim)
        db.sql("insert into promocao (slug, titulo, descricao, condicao, inicio, fim, ativa) values ('velha', 'Velha', 'x', 'x', ?, ?, true)")
                .params(HOJE.minusDays(10), HOJE.minusDays(1)).update();
        servico.virarODia();
        boolean ativa = db.sql("select ativa from promocao where slug = 'velha'").query(Boolean.class).single();
        org.assertj.core.api.Assertions.assertThat(ativa).isFalse();
    }
}
