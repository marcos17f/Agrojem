package br.com.agrojem.api;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Perfis do CRM: quem entra em cada grupo de rotas (conferido no servidor, não só no menu). */
class CrmAcessoIT extends TesteIntegracao {

    @Test
    void vendedorPrecisaDeFrente() throws Exception {
        mvc.perform(post("/v1/admin/usuarios").cookie(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Sem frente\",\"email\":\"sem-frente@teste.local\",\"senha\":\"senha-de-teste-123\",\"perfil\":\"VENDEDOR\",\"frentes\":[],\"ativo\":true}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Escolha pelo menos uma frente para o vendedor."));
    }

    @Test
    void vendedorLeOCatalogoMasNaoEdita() throws Exception {
        Cookie vendedor = novoUsuario("VENDEDOR", "DRONES", "IRRIGACAO");
        mvc.perform(get("/v1/auth/eu").cookie(vendedor))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("VENDEDOR"))
                .andExpect(jsonPath("$.frentes", containsInAnyOrder("DRONES", "IRRIGACAO")));
        mvc.perform(get("/v1/admin/produtos").cookie(vendedor)).andExpect(status().isOk());
        mvc.perform(get("/v1/admin/categorias").cookie(vendedor)).andExpect(status().isOk());
        mvc.perform(post("/v1/admin/produtos").cookie(vendedor).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/metricas").cookie(vendedor)).andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/usuarios").cookie(vendedor)).andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/crm/configuracao").cookie(vendedor)).andExpect(status().isForbidden());
    }

    @Test
    void editorFicaForaDoCrm() throws Exception {
        Cookie editor = novoUsuario("EDITOR");
        mvc.perform(get("/v1/admin/crm/orcamentos").cookie(editor)).andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/produtos").cookie(editor)).andExpect(status().isOk());
    }

    @Test
    void configuracaoDoCrmSoAdminComVersaoEExpedienteValido() throws Exception {
        Cookie admin = admin();
        mvc.perform(get("/v1/admin/crm/configuracao").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.validadePropostaDias").value(7))
                .andExpect(jsonPath("$.expediente[0].inicio").value("07:30"));
        String repetido = """
                {"validadePropostaDias":7,"esfriandoHoras":2,"semRespostaDias":3,"retencaoMeses":12,
                 "expediente":[{"dia":1,"inicio":"08:00","fim":"18:00"},{"dia":1,"inicio":"08:00","fim":"12:00"}]}""";
        mvc.perform(put("/v1/admin/crm/configuracao").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(repetido))
                .andExpect(status().isBadRequest());
        String invertido = repetido.replace("{\"dia\":1,\"inicio\":\"08:00\",\"fim\":\"12:00\"}", "{\"dia\":2,\"inicio\":\"12:00\",\"fim\":\"08:00\"}");
        mvc.perform(put("/v1/admin/crm/configuracao").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(invertido))
                .andExpect(status().isBadRequest());
        String foraDoLimite = repetido.replace("\"esfriandoHoras\":2", "\"esfriandoHoras\":0");
        mvc.perform(put("/v1/admin/crm/configuracao").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(foraDoLimite))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.esfriandoHoras").exists());
        String versaoVelha = invertido.replace("{\"dia\":2,\"inicio\":\"12:00\",\"fim\":\"08:00\"}", "{\"dia\":2,\"inicio\":\"08:00\",\"fim\":\"12:00\"}")
                .replace("\"retencaoMeses\":12,", "\"retencaoMeses\":12,\"versao\":999,");
        mvc.perform(put("/v1/admin/crm/configuracao").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(versaoVelha))
                .andExpect(status().isConflict());
    }

    @Test
    void categoriaTemFrenteObrigatoria() throws Exception {
        mvc.perform(get("/v1/categorias"))
                .andExpect(jsonPath("$[?(@.slug == 'pecas-drone')].frente").value("DRONES"))
                .andExpect(jsonPath("$[?(@.slug == 'irrigacao')].frente").value("IRRIGACAO"))
                .andExpect(jsonPath("$[?(@.slug == 'madeira')].frente").value("GURGUEIA"));
        mvc.perform(post("/v1/admin/categorias").cookie(admin()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Sem frente\",\"descricao\":\"x\",\"ordem\":9}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.frente").value("escolha a frente"));
    }

    @Test
    void agendaIsolaCompromissosPorVendedorEImpedeAlteracaoDeOutro() throws Exception {
        Cookie v1 = novoUsuario("VENDEDOR", "DRONES");
        Cookie v2 = novoUsuario("VENDEDOR", "DRONES");

        String clienteJson = mvc.perform(post("/v1/admin/crm/clientes").cookie(v1).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Fazenda Isolada\",\"whatsapp\":\"" + numeroFicticio()
                                + "\",\"cidade\":\"Bom Jesus\",\"uf\":\"PI\",\"origem\":\"VISITA\",\"aceitaPromocoes\":false}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int clienteId = JsonPath.read(clienteJson, "$.id");

        String compJson = mvc.perform(post("/v1/admin/crm/agenda").cookie(v1).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + clienteId + ",\"tipo\":\"VISITA\",\"quando\":\"2026-12-01T14:00:00Z\",\"observacao\":\"teste\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int compId = JsonPath.read(compJson, "$.id");

        // v1 vê o próprio compromisso; v2 não vê nem pode alterar o status dele
        mvc.perform(get("/v1/admin/crm/agenda").cookie(v1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(compId)));
        mvc.perform(get("/v1/admin/crm/agenda").cookie(v2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", not(hasItem(compId))));
        mvc.perform(post("/v1/admin/crm/agenda/" + compId + "/status").cookie(v2).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELADO\"}"))
                .andExpect(status().isForbidden());

        // admin vê e consegue operar normalmente
        mvc.perform(get("/v1/admin/crm/agenda").cookie(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(compId)));
    }

    @Test
    void limparConversasDoWhatsappEhExclusivoDeAdmin() throws Exception {
        Cookie vendedor = novoUsuario("VENDEDOR", "DRONES");
        mvc.perform(delete("/v1/admin/whatsapp/conversas").cookie(vendedor)).andExpect(status().isForbidden());
        mvc.perform(delete("/v1/admin/whatsapp/conversas").cookie(admin())).andExpect(status().isNoContent());
    }
}
