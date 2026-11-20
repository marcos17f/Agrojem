package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import br.com.agrojem.api.crm.ConversaService.Recebida;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** Extração do payload MESSAGES_UPSERT: pega texto/número/nome e ignora o que não deve virar conversa. */
class ConversaServiceTest {
    private final ObjectMapper json = new ObjectMapper();

    private Optional<Recebida> extrair(String data) throws Exception {
        JsonNode n = json.readTree(data);
        return ConversaService.extrair(n);
    }

    @Test
    void mensagemDeTextoViraRecebida() throws Exception {
        var r = extrair("""
                {"key":{"remoteJid":"558681640402@s.whatsapp.net","fromMe":false,"id":"ABC123"},
                 "pushName":"João","message":{"conversation":"Olá, quero um orçamento"}}""");
        assertThat(r).isPresent();
        assertThat(r.get().numero()).isEqualTo("558681640402");
        assertThat(r.get().nome()).isEqualTo("João");
        assertThat(r.get().texto()).isEqualTo("Olá, quero um orçamento");
        assertThat(r.get().waId()).isEqualTo("ABC123");
    }

    @Test
    void pegaTextoDeExtendedTextMessage() throws Exception {
        var r = extrair("""
                {"key":{"remoteJid":"5586999990000@s.whatsapp.net","fromMe":false,"id":"X"},
                 "message":{"extendedTextMessage":{"text":"responder a uma mensagem"}}}""");
        assertThat(r).isPresent();
        assertThat(r.get().texto()).isEqualTo("responder a uma mensagem");
    }

    @Test
    void enviadaPelaLojaViraSaidaSemNome() throws Exception {
        var r = extrair("""
                {"key":{"remoteJid":"558681640402@s.whatsapp.net","fromMe":true,"id":"LOJA1"},
                 "pushName":"Agrojem","message":{"conversation":"Temos sim, não é caro • 👍"}}""");
        assertThat(r).isPresent();
        assertThat(r.get().daLoja()).isTrue();
        assertThat(r.get().nome()).isNull(); // pushName da enviada é o da loja, não do cliente
        assertThat(r.get().texto()).isEqualTo("Temos sim, não é caro • 👍");
        assertThat(r.get().waId()).isEqualTo("LOJA1");
    }

    @Test
    void ignoraGrupoStatusESemTexto() throws Exception {
        assertThat(extrair("""
                {"key":{"remoteJid":"123456@g.us","fromMe":false,"id":"2"},"message":{"conversation":"oi grupo"}}""")).isEmpty();
        assertThat(extrair("""
                {"key":{"remoteJid":"status@broadcast","fromMe":true,"id":"4"},"message":{"conversation":"meu status"}}""")).isEmpty();
        assertThat(extrair("""
                {"key":{"remoteJid":"5586@s.whatsapp.net","fromMe":false,"id":"3"},"message":{"imageMessage":{}}}""")).isEmpty();
    }

    @Test
    void webhookExigeChaveEInstanciaConfiguradasENaoAceitaVazio() throws Exception {
        JsonNode valido = json.readTree("{\"apikey\":\"segredo-real\",\"instance\":\"agrojem\"}");
        JsonNode vazio = json.readTree("{\"apikey\":\"\",\"instance\":\"agrojem\"}");
        JsonNode errado = json.readTree("{\"apikey\":\"errada\",\"instance\":\"agrojem\"}");

        assertThat(ConversaService.webhookAutorizado(valido, "segredo-real", "agrojem")).isTrue();
        assertThat(ConversaService.webhookAutorizado(errado, "segredo-real", "agrojem")).isFalse();
        assertThat(ConversaService.webhookAutorizado(vazio, "", "agrojem")).isFalse();
        assertThat(ConversaService.webhookAutorizado(valido, "segredo-real", "")).isFalse();
    }

    @Test
    void limparTudoRemoveMensagensEmLote() {
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        ConversaService servico = new ConversaService(
                mensagens, mock(ClienteService.class), mock(EvolutionService.class), new EvolutionProps("", "", ""), mock(Logado.class));

        servico.limparTudo();

        verify(mensagens).deleteAllInBatch();
    }
}
