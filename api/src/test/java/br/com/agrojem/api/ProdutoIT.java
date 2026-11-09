package br.com.agrojem.api;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class ProdutoIT extends TesteIntegracao {

    private static String form(String nome, String slug) {
        return """
                {"slug":"%s","nome":"%s","categoria":"irrigacao","divisao":"multigraos","marca":"Teste",
                 "resumo":"Resumo do produto","descricao":"Descrição completa","destaques":["Bom","Barato"],
                 "especificacoes":[{"rotulo":"Vazão","valor":"10 L/h"}],"icone":"aspersor",
                 "fotos":[{"url":"/img/aspersores-senninger.webp","alt":"Aspersor"}],"destaque":false}
                """.formatted(slug, nome);
    }

    @Test
    void seedTemOs32ProdutosNaOrdemDoSiteComOsMesmosCampos() throws Exception {
        mvc.perform(get("/v1/produtos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", greaterThanOrEqualTo(32)))
                .andExpect(jsonPath("$[0].slug").value("dji-agras-t100"))
                .andExpect(jsonPath("$[0].imagem").value("/img/dji-agras-t100.webp"));
        mvc.perform(get("/v1/produtos/dji-agras-t55"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vitrine.intro").isNotEmpty())
                .andExpect(jsonPath("$.credito").doesNotExist()); // campo nulo some do JSON (= opcional no TypeScript)
        mvc.perform(get("/v1/produtos/nao-existe")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Produto não encontrado."));
    }

    @Test
    void criarEditarDesativarEDuplicar() throws Exception {
        Cookie sessao = admin();
        String criado = mvc.perform(post("/v1/admin/produtos").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Aspersor Ação 3/4", "")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("aspersor-acao-3-4")) // slug automático sem acento
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(criado, "$.id");

        mvc.perform(get("/v1/produtos/aspersor-acao-3-4")).andExpect(status().isOk());

        // slug repetido é recusado
        mvc.perform(post("/v1/admin/produtos").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Outro", "aspersor-acao-3-4")))
                .andExpect(status().isConflict());

        mvc.perform(put("/v1/admin/produtos/" + id).cookie(sessao).contentType(MediaType.APPLICATION_JSON).content(form("Aspersor Ação 1", "aspersor-acao-1")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.slug").value("aspersor-acao-1"));

        // desativado some do site, mas continua no painel
        mvc.perform(patch("/v1/admin/produtos/" + id + "/ativo").cookie(sessao).contentType(MediaType.APPLICATION_JSON).content("{\"ativo\":false}"))
                .andExpect(status().isOk());
        mvc.perform(get("/v1/produtos/aspersor-acao-1")).andExpect(status().isNotFound());
        mvc.perform(get("/v1/produtos")).andExpect(jsonPath("$[*].slug", not(hasItem("aspersor-acao-1"))));
        mvc.perform(get("/v1/admin/produtos").param("busca", "aspersor ação 1").cookie(sessao)).andExpect(jsonPath("$[0].ativo").value(false));

        mvc.perform(post("/v1/admin/produtos/" + id + "/duplicar").cookie(sessao))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("aspersor-acao-1-copia"))
                .andExpect(jsonPath("$.ativo").value(false));
    }

    @Test
    void validacaoDevolveCamposEmPortugues() throws Exception {
        mvc.perform(post("/v1/admin/produtos").cookie(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content(form("", "Slug Inválido")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Dados inválidos"))
                .andExpect(jsonPath("$.campos.nome").value("informe o nome"))
                .andExpect(jsonPath("$.campos.slug").value("use só letras minúsculas, números e hífen"));
    }

    @Test
    void categoriaProtegidaNaoPodeSerApagada() throws Exception {
        mvc.perform(delete("/v1/admin/categorias/drones").cookie(admin()))
                .andExpect(status().isConflict());
    }
}
