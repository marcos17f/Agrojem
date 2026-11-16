package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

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
    void ignoraEnviadaPelaLojaGrupoESemTexto() throws Exception {
        assertThat(extrair("""
                {"key":{"remoteJid":"5586@s.whatsapp.net","fromMe":true,"id":"1"},"message":{"conversation":"oi"}}""")).isEmpty();
        assertThat(extrair("""
                {"key":{"remoteJid":"123456@g.us","fromMe":false,"id":"2"},"message":{"conversation":"oi grupo"}}""")).isEmpty();
        assertThat(extrair("""
                {"key":{"remoteJid":"5586@s.whatsapp.net","fromMe":false,"id":"3"},"message":{"imageMessage":{}}}""")).isEmpty();
    }
}
