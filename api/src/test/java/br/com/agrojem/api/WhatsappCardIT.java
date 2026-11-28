package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Webhook da Evolution → card no funil: só quem pede orçamento vira card, e um card em andamento por cliente. */
class WhatsappCardIT extends TesteIntegracao {
    @Autowired
    JdbcClient db;

    private void mensagem(String numero, String id, String texto) throws Exception {
        mvc.perform(post("/v1/publico/whatsapp/webhook").contentType(MediaType.APPLICATION_JSON).content("""
                        {"apikey":"chave-de-teste","instance":"agrojem","data":{
                          "key":{"remoteJid":"%s@s.whatsapp.net","fromMe":false,"id":"%s"},
                          "pushName":"Produtor Teste","message":{"conversation":"%s"}}}""".formatted(numero, id, texto)))
                .andExpect(status().isNoContent());
    }

    private static String numero() {
        return "55" + numeroFicticio().replaceAll("\\D", "");
    }

    private Map<String, Object> cards(String numero) {
        return db.sql("""
                        select count(*) as total, min(o.frente) as frente, min(o.status) as status, min(o.origem) as origem
                        from orcamento o join cliente c on c.id = o.cliente_id where c.whatsapp = ?""")
                .param(numero).query().singleRow();
    }

    @Test
    void pedidoDeOrcamentoAbreUmCardNovoNaFrenteCerta() throws Exception {
        String n = numero();
        mensagem(n, "A-" + n, "Oi, quero um orçamento de drone");

        Map<String, Object> c = cards(n);
        assertThat(c.get("total")).isEqualTo(1L);
        assertThat(c).containsEntry("frente", "DRONES").containsEntry("status", "NOVO").containsEntry("origem", "WHATSAPP");
    }

    @Test
    void segundaMensagemComCardEmAndamentoNaoDuplica() throws Exception {
        String n = numero();
        mensagem(n, "B1-" + n, "quanto custa o drone?");
        mensagem(n, "B2-" + n, "qual o preço do drone T25?");

        assertThat(cards(n).get("total")).isEqualTo(1L);
    }

    @Test
    void conversaSemPedidoNaoViraClienteNemCard() throws Exception {
        String n = numero();
        mensagem(n, "C-" + n, "oi, bom dia");

        assertThat(db.sql("select count(*) from cliente where whatsapp = ?").param(n).query(Long.class).single()).isZero();
    }

    @Test
    void waIdDuplicadoNoWebhookNaoLancaErroNemDuplicaMensagem() throws Exception {
        String n = numero();
        String waId = "DUP-" + n;
        mensagem(n, waId, "quero um orçamento de pivô");
        mensagem(n, waId, "quero um orçamento de pivô");

        assertThat(db.sql("select count(*) from mensagem_whatsapp where wa_id = ?").param(waId).query(Long.class).single()).isEqualTo(1L);
        assertThat(cards(n).get("total")).isEqualTo(1L);
    }
}
