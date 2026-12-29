package br.com.agrojem.api;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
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

/** Spec 002, história 3: cliente único por WhatsApp, carteira, visibilidade do vendedor, aceite de promoções. */
class ClienteIT extends TesteIntegracao {

    private String cliente(String nome, String whatsapp) {
        return """
                {"nome":"%s","whatsapp":"%s","cidade":"Bom Jesus","uf":"PI","culturas":["SOJA","MILHO"],
                 "areaHa":350.5,"origem":"BALCAO","aceitaPromocoes":false}""".formatted(nome, whatsapp);
    }

    private long criar(Cookie quem, String corpo) throws Exception {
        String r = mvc.perform(post("/v1/admin/crm/clientes").cookie(quem).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(r, "$.id")).longValue();
    }

    @Test
    void lgpdExportaEAnonimizaAPedidoDoTitularSoGestor() throws Exception {
        Cookie admin = admin();
        String numero = numeroFicticio();
        long id = criar(admin, cliente("Titular LGPD", numero));
        Cookie vendedor = novoUsuario("VENDEDOR", "DRONES");
        mvc.perform(get("/v1/admin/crm/clientes/" + id + "/exportar").cookie(vendedor)).andExpect(status().isForbidden());
        mvc.perform(post("/v1/admin/crm/clientes/" + id + "/anonimizar").cookie(vendedor)).andExpect(status().isForbidden());

        mvc.perform(get("/v1/admin/crm/clientes/" + id + "/exportar").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cliente.nome").value("Titular LGPD"))
                .andExpect(jsonPath("$.cliente.whatsapp").value("55" + numero.replaceAll("\\D", "")))
                .andExpect(jsonPath("$.mensagens").isArray())
                .andExpect(jsonPath("$.compromissos").isArray());

        mvc.perform(post("/v1/admin/crm/clientes/" + id + "/anonimizar").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Cliente anonimizado"))
                .andExpect(jsonPath("$.cidade").value("-"))
                .andExpect(jsonPath("$.aceitaPromocoes").value(false))
                .andExpect(jsonPath("$.arquivado").value(true));
        // o número some: um cadastro novo com o mesmo WhatsApp não esbarra no anonimizado
        criar(admin, cliente("Titular voltou", numero));
    }

    @Test
    void mesmoWhatsappEscritoDeOutroJeitoNaoDuplica() throws Exception {
        Cookie admin = admin();
        String numero = numeroFicticio();
        long id = criar(admin, cliente("Produtor Um", numero));
        mvc.perform(get("/v1/admin/crm/clientes/" + id).cookie(admin))
                .andExpect(jsonPath("$.whatsapp").value("55" + numero.replaceAll("\\D", "")))
                .andExpect(jsonPath("$.culturas[1]").value("MILHO"));
        String outraEscrita = "+55 " + numero;
        mvc.perform(post("/v1/admin/crm/clientes").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(cliente("Outro", outraEscrita)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Já existe o cliente Produtor Um (nº " + id + ") com este WhatsApp."));
        mvc.perform(post("/v1/admin/crm/clientes").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(cliente("Errado", "12345")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.whatsapp").value("WhatsApp inválido: informe DDD + número"));
        mvc.perform(post("/v1/admin/crm/clientes").cookie(admin).contentType(MediaType.APPLICATION_JSON).content(cliente("", numeroFicticio()).replace("\"BALCAO\"", "null")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").exists())
                .andExpect(jsonPath("$.campos.origem").exists());
    }

    @Test
    void vendedorVeSoACarteiraDeleEOsSemDono() throws Exception {
        Cookie ana = novoUsuario("VENDEDOR", "DRONES");
        Cookie beto = novoUsuario("VENDEDOR", "IRRIGACAO");
        long daAna = criar(ana, cliente("Cliente da Ana", numeroFicticio()));
        long semDono = criar(admin(), cliente("Cliente sem dono", numeroFicticio()));

        mvc.perform(get("/v1/admin/crm/clientes/" + daAna).cookie(ana))
                .andExpect(jsonPath("$.vendedor.nome").value("VENDEDOR de teste"))
                .andExpect(jsonPath("$.carteira[0].para.nome").value("VENDEDOR de teste")); // cadastro registra a carteira
        mvc.perform(get("/v1/admin/crm/clientes/" + daAna).cookie(beto))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Este cliente é da carteira de outro vendedor."));
        mvc.perform(put("/v1/admin/crm/clientes/" + daAna).cookie(beto).contentType(MediaType.APPLICATION_JSON).content(cliente("Tomado", numeroFicticio())))
                .andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/crm/clientes").cookie(beto))
                .andExpect(jsonPath("$[*].id", not(hasItem((int) daAna))))
                .andExpect(jsonPath("$[*].id", hasItem((int) semDono)));
        mvc.perform(get("/v1/admin/crm/clientes/" + semDono).cookie(beto)).andExpect(status().isOk());
        mvc.perform(get("/v1/admin/crm/clientes").cookie(admin()))
                .andExpect(jsonPath("$[*].id", hasItem((int) daAna)));
    }

    @Test
    void soAdminTransfereACarteiraEFicaRegistrado() throws Exception {
        Cookie admin = admin();
        Cookie ana = novoUsuario("VENDEDOR", "DRONES");
        long id = criar(ana, cliente("Carteira", numeroFicticio()));
        long beto = ((Number) JsonPath.read(mvc.perform(get("/v1/auth/eu").cookie(novoUsuario("VENDEDOR", "DRONES")))
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();

        mvc.perform(put("/v1/admin/crm/clientes/" + id + "/carteira").cookie(ana).contentType(MediaType.APPLICATION_JSON).content("{\"vendedorId\":" + beto + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/v1/admin/crm/clientes/" + id + "/carteira").cookie(admin).contentType(MediaType.APPLICATION_JSON).content("{\"vendedorId\":" + beto + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vendedor.id").value(beto))
                .andExpect(jsonPath("$.carteira[0].de.nome").value("VENDEDOR de teste"))
                .andExpect(jsonPath("$.carteira[0].para.id").value(beto))
                .andExpect(jsonPath("$.carteira[0].por.nome").value("Administrador"));
        // agora a Ana não vê mais
        mvc.perform(get("/v1/admin/crm/clientes/" + id).cookie(ana)).andExpect(status().isForbidden());

        long editor = ((Number) JsonPath.read(mvc.perform(get("/v1/auth/eu").cookie(novoUsuario("EDITOR")))
                .andReturn().getResponse().getContentAsString(), "$.id")).longValue();
        mvc.perform(put("/v1/admin/crm/clientes/" + id + "/carteira").cookie(admin).contentType(MediaType.APPLICATION_JSON).content("{\"vendedorId\":" + editor + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.vendedorId").exists());
        mvc.perform(put("/v1/admin/crm/clientes/" + id + "/carteira").cookie(admin).contentType(MediaType.APPLICATION_JSON).content("{\"vendedorId\":null}"))
                .andExpect(jsonPath("$.vendedor").doesNotExist());
    }

    @Test
    void aceiteDePromocoesGuardaDataECanal() throws Exception {
        Cookie admin = admin();
        String numero = numeroFicticio();
        long id = criar(admin, cliente("Aceite", numero).replace("\"aceitaPromocoes\":false", "\"aceitaPromocoes\":true"));
        String ficha = mvc.perform(get("/v1/admin/crm/clientes/" + id).cookie(admin))
                .andExpect(jsonPath("$.aceitaPromocoes").value(true))
                .andExpect(jsonPath("$.consentimentoEm", notNullValue()))
                .andExpect(jsonPath("$.consentimentoCanal").value("painel"))
                .andReturn().getResponse().getContentAsString();
        int versao = JsonPath.read(ficha, "$.versao");
        mvc.perform(put("/v1/admin/crm/clientes/" + id).cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(cliente("Aceite", numero).replace("}", ",\"versao\":" + versao + "}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aceitaPromocoes").value(false))
                .andExpect(jsonPath("$.consentimentoEm").doesNotExist());
        // edição com a versão antiga: outra pessoa já salvou
        mvc.perform(put("/v1/admin/crm/clientes/" + id).cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(cliente("Aceite", numero).replace("}", ",\"versao\":" + versao + "}")))
                .andExpect(status().isConflict());
    }

    @Test
    void arquivarSoAdminESaiDaListaDeTrabalho() throws Exception {
        Cookie admin = admin();
        Cookie vendedor = novoUsuario("VENDEDOR", "GURGUEIA");
        String numero = numeroFicticio();
        long id = criar(vendedor, cliente("Arquivável", numero));
        mvc.perform(patch("/v1/admin/crm/clientes/" + id + "/arquivado").cookie(vendedor).contentType(MediaType.APPLICATION_JSON).content("{\"arquivado\":true}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/v1/admin/crm/clientes/" + id + "/arquivado").cookie(admin).contentType(MediaType.APPLICATION_JSON).content("{\"arquivado\":true}"))
                .andExpect(jsonPath("$.arquivado").value(true));
        mvc.perform(get("/v1/admin/crm/clientes").cookie(admin)).andExpect(jsonPath("$[*].id", not(hasItem((int) id))));
        mvc.perform(get("/v1/admin/crm/clientes?arquivados=true").cookie(admin)).andExpect(jsonPath("$[*].id", hasItem((int) id)));
        // busca pelo número, digitado com máscara
        mvc.perform(get("/v1/admin/crm/clientes").param("arquivados", "true").param("busca", numero.substring(0, 9)).cookie(admin))
                .andExpect(jsonPath("$[*].id", hasItem((int) id)));
    }
}
