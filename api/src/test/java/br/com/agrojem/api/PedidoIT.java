package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;

/** Spec 002, história 1: o carrinho do site vira orçamento registrado (público, com proteção contra abuso). */
class PedidoIT extends TesteIntegracao {
    private static final AtomicInteger IP = new AtomicInteger(1);

    @Autowired
    JdbcClient db;

    private static String pedido(String whatsapp, String itens) {
        return """
                {"nome":"Produtor do Site","whatsapp":"%s","cidade":"Currais – PI","observacao":"Preciso para a safra",
                 "aceitaPromocoes":false,"itens":[%s]}""".formatted(whatsapp, itens);
    }

    private ResultActions enviar(String corpo) throws Exception {
        String ip = "10.9." + (IP.get() / 250) + "." + (IP.getAndIncrement() % 250); // um IP por envio: o teste do limite por IP é separado
        return mvc.perform(post("/v1/orcamentos").contentType(MediaType.APPLICATION_JSON).content(corpo)
                .with(r -> { r.setRemoteAddr(ip); return r; }));
    }

    private long numero(ResultActions r) throws Exception {
        return ((Number) JsonPath.read(r.andReturn().getResponse().getContentAsString(), "$.numero")).longValue();
    }

    @Test
    void carrinhoMistoViraUmOrcamentoPorFrenteNoMesmoPedido() throws Exception {
        String numero = numeroFicticio();
        long pedido = numero(enviar(pedido(numero, "{\"slug\":\"dji-agras-t100\",\"quantidade\":1},{\"slug\":\"aspersores-senninger\",\"quantidade\":20}"))
                .andExpect(status().isCreated()));
        var linhas = db.sql("select frente, origem, status, observacao from orcamento where pedido_id = ? order by frente").param(pedido).query().listOfRows();
        assertThat(linhas).extracting(l -> l.get("frente")).containsExactly("DRONES", "IRRIGACAO");
        assertThat(linhas).allSatisfy(l -> {
            assertThat(l.get("origem")).isEqualTo("SITE");
            assertThat(l.get("status")).isEqualTo("NOVO");
            assertThat(l.get("observacao")).isEqualTo("Preciso para a safra");
        });
        Cookie admin = admin();
        long id = db.sql("select id from orcamento where pedido_id = ? and frente = 'IRRIGACAO'").param(pedido).query(Long.class).single();
        mvc.perform(get("/v1/admin/crm/orcamentos/" + id).cookie(admin))
                .andExpect(jsonPath("$.card.pedido").value(pedido))
                .andExpect(jsonPath("$.card.itens[0].produtoNome").exists())
                .andExpect(jsonPath("$.card.itens[0].quantidade").value(20))
                .andExpect(jsonPath("$.historico[0].tipo").value("CRIADO"))
                .andExpect(jsonPath("$.historico[0].usuario").doesNotExist()); // veio do site

        // o mesmo produtor pede de novo, com o número escrito de outro jeito: mesmo cliente
        long outro = numero(enviar(pedido("+55 " + numero, "{\"slug\":\"dji-agras-t55\",\"quantidade\":1}")));
        assertThat(db.sql("select count(distinct cliente_id) from orcamento where pedido_id in (?, ?)").params(pedido, outro).query(Long.class).single()).isEqualTo(1);
    }

    @Test
    void cliqueDuploDevolveOMesmoPedido() throws Exception {
        String corpo = pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t100\",\"quantidade\":2}");
        long primeiro = numero(enviar(corpo));
        assertThat(numero(enviar(corpo))).isEqualTo(primeiro);
        assertThat(db.sql("select count(*) from orcamento where pedido_id = ?").param(primeiro).query(Long.class).single()).isEqualTo(1);
        assertThat(numero(enviar(corpo.replace("\"quantidade\":2", "\"quantidade\":3")))).isNotEqualTo(primeiro);
    }

    @Test
    void campoInvisivelPreenchidoNaoGrava() throws Exception {
        String numero = numeroFicticio();
        enviar(pedido(numero, "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}").replace("\"aceitaPromocoes\":false", "\"aceitaPromocoes\":false,\"empresa\":\"Spam LTDA\""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero").doesNotExist());
        assertThat(db.sql("select count(*) from cliente where whatsapp = ?").param("55" + numero.replaceAll("\\D", "")).query(Long.class).single()).isZero();
    }

    @Test
    void limitePorNumeroEPorIp() throws Exception {
        String numero = numeroFicticio();
        for (int i = 1; i <= 5; i++) enviar(pedido(numero, "{\"slug\":\"dji-agras-t100\",\"quantidade\":" + i + "}")).andExpect(status().isCreated());
        enviar(pedido(numero, "{\"slug\":\"dji-agras-t100\",\"quantidade\":6}")).andExpect(status().isTooManyRequests());

        for (int i = 1; i <= 10; i++) {
            mvc.perform(post("/v1/orcamentos").contentType(MediaType.APPLICATION_JSON).content(pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}"))
                    .with(r -> { r.setRemoteAddr("10.8.8.8"); return r; })).andExpect(status().isCreated());
        }
        mvc.perform(post("/v1/orcamentos").contentType(MediaType.APPLICATION_JSON).content(pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}"))
                .with(r -> { r.setRemoteAddr("10.8.8.8"); return r; })).andExpect(status().isTooManyRequests());
    }

    @Test
    void produtoForaDoCatalogoERecusadoEOsOutrosSeguem() throws Exception {
        enviar(pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t100\",\"quantidade\":1},{\"slug\":\"produto-que-saiu\",\"quantidade\":1}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recusados", contains("produto-que-saiu")));
        enviar(pedido(numeroFicticio(), "{\"slug\":\"produto-que-saiu\",\"quantidade\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.itens").value("nenhum produto do orçamento está mais disponível"));
        enviar(pedido("123", "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.whatsapp").exists());
        enviar(pedido(numeroFicticio(), ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.itens").value("o orçamento está vazio"));
    }

    @Test
    void clienteDaCarteiraJaEntraComOVendedorESemSobrescreverOsDados() throws Exception {
        Cookie vendedor = novoUsuario("VENDEDOR", "DRONES");
        String numero = numeroFicticio();
        mvc.perform(post("/v1/admin/crm/clientes").cookie(vendedor).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Fazenda Boa Vista\",\"whatsapp\":\"" + numero + "\",\"cidade\":\"Bom Jesus\",\"origem\":\"VISITA\"}"))
                .andExpect(status().isCreated());
        long pedido = numero(enviar(pedido(numero, "{\"slug\":\"dji-agras-t100\",\"quantidade\":1},{\"slug\":\"aspersores-senninger\",\"quantidade\":1}")
                .replace("\"aceitaPromocoes\":false", "\"aceitaPromocoes\":true")));
        var porFrente = db.sql("select frente, status, vendedor_id is not null as com_vendedor from orcamento where pedido_id = ? order by frente").param(pedido).query().listOfRows();
        assertThat(porFrente.get(0)).containsEntry("frente", "DRONES").containsEntry("status", "EM_ATENDIMENTO").containsEntry("com_vendedor", true);
        assertThat(porFrente.get(1)).containsEntry("frente", "IRRIGACAO").containsEntry("status", "NOVO").containsEntry("com_vendedor", false);
        // LGPD: cliente já existente não tem nome nem consentimento sobrescritos por formulário público anônimo
        var cliente = db.sql("select nome, aceita_promocoes, consentimento_canal from cliente where whatsapp = ?").param("55" + numero.replaceAll("\\D", "")).query().singleRow();
        assertThat(cliente).containsEntry("nome", "Fazenda Boa Vista").containsEntry("aceita_promocoes", false);
        assertThat(cliente.get("consentimento_canal")).isNull();

        // cliente novo criado pelo site com aceite registra consentimento normalmente
        String numeroNovo = numeroFicticio();
        enviar(pedido(numeroNovo, "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}").replace("\"aceitaPromocoes\":false", "\"aceitaPromocoes\":true"))
                .andExpect(status().isCreated());
        var novo = db.sql("select aceita_promocoes, consentimento_canal from cliente where whatsapp = ?").param("55" + numeroNovo.replaceAll("\\D", "")).query().singleRow();
        assertThat(novo).containsEntry("aceita_promocoes", true).containsEntry("consentimento_canal", "site");
    }

    @Test
    void corpoGrandeDemaisERecusadoAntesDeLer() throws Exception {
        String enorme = pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t100\",\"quantidade\":1}").replace("Preciso para a safra", "x".repeat(70_000));
        enviar(enorme).andExpect(status().isPayloadTooLarge());
    }

    @Test
    void rotaPublicaNaoPrecisaDeLogin() throws Exception {
        enviar(pedido(numeroFicticio(), "{\"slug\":\"dji-agras-t55\",\"quantidade\":1}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recusados").isEmpty());
        mvc.perform(get("/v1/admin/crm/orcamentos")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v1/admin/crm/orcamentos").cookie(admin())).andExpect(jsonPath("$.cards[*].origem", org.hamcrest.Matchers.hasItem("SITE")));
    }
}
