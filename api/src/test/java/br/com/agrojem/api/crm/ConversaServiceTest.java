package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.com.agrojem.api.crm.ConversaService.Recebida;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionOperations;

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
                mensagens, mock(ClienteService.class), mock(EvolutionService.class), new EvolutionProps("", "", ""), mock(Logado.class),
                mock(OrcamentoService.class), TransactionOperations.withoutTransaction());

        servico.limparTudo();

        verify(mensagens).deleteAllInBatch();
    }

    @Test
    void contatoLidUsaOTelefoneDeRemoteJidAltEIgnoraSemEle() throws Exception {
        var comAlt = extrair("""
                {"key":{"remoteJid":"184738291029384@lid","remoteJidAlt":"558681640402@s.whatsapp.net","fromMe":false,"id":"L1"},
                 "message":{"conversation":"oi"}}""");
        assertThat(comAlt).isPresent();
        assertThat(comAlt.get().numero()).isEqualTo("558681640402");
        assertThat(extrair("""
                {"key":{"remoteJid":"184738291029384@lid","fromMe":false,"id":"L2"},"message":{"conversation":"oi"}}""")).isEmpty();
    }

    @Test
    void pedeSaidaAceitaVariacoesEIgnoraSairNoMeioDaFrase() {
        for (String t : new String[] {"SAIR", "sair.", " Sair por favor", "Parar de enviar", "pare", "STOP", "!!sair"}) {
            assertThat(ConversaService.pedeSaida(t)).as(t).isTrue();
        }
        for (String t : new String[] {"quero sair do pivô", "obrigado", "pareceu bom", "", "!!!"}) {
            assertThat(ConversaService.pedeSaida(t)).as(t).isFalse();
        }
    }

    @Test
    void pedeAtendimentoIgnoraAcentoEMaiuscula() {
        assertThat(ConversaService.pedeAtendimento("Quero um ORÇAMENTO de drone")).isTrue();
        assertThat(ConversaService.pedeAtendimento("qual o preço da bomba?")).isTrue();
        assertThat(ConversaService.pedeAtendimento("oi, tudo bem? bom dia")).isFalse();
    }

    private record Montagem(ConversaService servico, MensagemWhatsappRepository mensagens, ClienteService clientes, OrcamentoService orcamentos) {}

    private Montagem montar() {
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        when(mensagens.registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any())).thenReturn(1);
        ClienteService clientes = mock(ClienteService.class);
        OrcamentoService orcamentos = mock(OrcamentoService.class);
        var servico = new ConversaService(mensagens, clientes, mock(EvolutionService.class),
                new EvolutionProps("", "chave", "agrojem"), mock(Logado.class), orcamentos, TransactionOperations.withoutTransaction());
        return new Montagem(servico, mensagens, clientes, orcamentos);
    }

    @Test
    void frenteDeEscolhePelaPalavra() {
        assertThat(ConversaService.frenteDe("preço do drone Agras T25")).isEqualTo(Frente.DRONES);
        assertThat(ConversaService.frenteDe("orçamento de um pivô")).isEqualTo(Frente.IRRIGACAO);
        assertThat(ConversaService.frenteDe("quanto custa o eucalipto?")).isEqualTo(Frente.GURGUEIA);
    }

    private JsonNode webhook(String texto) throws Exception {
        return json.readTree("""
                {"apikey":"chave","instance":"agrojem","data":{
                  "key":{"remoteJid":"5586981640402@s.whatsapp.net","fromMe":false,"id":"W1"},
                  "pushName":"Maria","message":{"conversation":"%s"}}}""".formatted(texto));
    }

    @Test
    void desconhecidoSemPedirNadaNaoViraClienteNemMensagem() throws Exception {
        var m = montar();
        when(m.clientes.porWhatsapp("5586981640402")).thenReturn(Optional.empty());

        m.servico.receber(webhook("oi, tudo bem?"));

        verify(m.clientes, never()).deWhatsapp(any(), any());
        verify(m.mensagens, never()).registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any());
        verify(m.orcamentos, never()).abrirDoWhatsapp(any(), any(), any());
    }

    @Test
    void desconhecidoQuePedeOrcamentoViraClienteEMensagem() throws Exception {
        var m = montar();
        when(m.clientes.porWhatsapp("5586981640402")).thenReturn(Optional.empty());
        Cliente maria = mock(Cliente.class);
        when(maria.getId()).thenReturn(42L);
        when(m.clientes.deWhatsapp("5586981640402", "Maria")).thenReturn(maria);

        m.servico.receber(webhook("quero um orçamento de drone"));

        verify(m.mensagens).registrarSeNovo(eq(42L), eq(true), eq("quero um orçamento de drone"), eq("W1"), eq(false), any());
        verify(m.orcamentos).abrirDoWhatsapp(maria, Frente.DRONES, "quero um orçamento de drone");
    }

    @Test
    void clienteExistenteQueDizSairPerdeOConsentimento() throws Exception {
        var m = montar();
        Cliente maria = mock(Cliente.class);
        when(maria.getId()).thenReturn(42L);
        when(m.clientes.porWhatsapp("5586981640402")).thenReturn(Optional.of(maria));
        when(m.clientes.deWhatsapp("5586981640402", "Maria")).thenReturn(maria);

        m.servico.receber(webhook("Sair."));

        verify(m.mensagens).registrarSeNovo(eq(42L), eq(true), eq("Sair."), eq("W1"), eq(false), any());
        verify(maria).consentimento(false, "whatsapp");
        verify(m.orcamentos, never()).abrirDoWhatsapp(any(), any(), any());
    }

    @Test
    void webhookIgnoraEventosQueNaoSaoMessagesUpsertETruncaWaId() throws Exception {
        assertThat(ConversaService.eventoPermitido(json.readTree("{\"event\":\"messages.upsert\"}"))).isTrue();
        assertThat(ConversaService.eventoPermitido(json.readTree("{\"event\":\"MESSAGES_UPSERT\"}"))).isTrue();
        assertThat(ConversaService.eventoPermitido(json.readTree("{}"))).isTrue();
        assertThat(ConversaService.eventoPermitido(json.readTree("{\"event\":\"messages.update\"}"))).isFalse();
        assertThat(ConversaService.eventoPermitido(json.readTree("{\"event\":\"connection.update\"}"))).isFalse();

        String longo = "x".repeat(200);
        var r = extrair("""
                {"key":{"remoteJid":"558681640402@s.whatsapp.net","fromMe":false,"id":"%s"},
                 "message":{"conversation":"oi"}}""".formatted(longo));
        assertThat(r).isPresent();
        assertThat(r.get().waId()).hasSize(128);
    }

    @Test
    void responderChamaEvolutionForaDaTransacaoEToleraWaIdDuplicadoSemExcecao() {
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        ClienteService clientes = mock(ClienteService.class);
        EvolutionService evolution = mock(EvolutionService.class);
        Logado logado = mock(Logado.class);
        Cliente c = new Cliente("Produtor", "5589981350004", "Bom Jesus", Origem.SITE);
        when(clientes.visivel(eq(7L), any())).thenReturn(c);
        when(mensagens.registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any())).thenReturn(0); // eco já gravou

        AtomicBoolean emTransacao = new AtomicBoolean(false);
        TransactionOperations tx = new TransactionOperations() {
            @Override
            public <T> T execute(TransactionCallback<T> action) {
                emTransacao.set(true);
                try {
                    return action.doInTransaction(mock(TransactionStatus.class));
                } finally {
                    emTransacao.set(false);
                }
            }
        };
        when(evolution.enviarTexto("5589981350004", "Olá!")).thenAnswer(inv -> {
            assertThat(emTransacao.get()).as("Evolution não pode rodar dentro de transação").isFalse();
            return "WA-ECO-1";
        });

        ConversaService servico = new ConversaService(mensagens, clientes, evolution,
                new EvolutionProps("", "chave", "agrojem"), logado, mock(OrcamentoService.class), tx);
        servico.responder(7L, "Olá!");

        verify(mensagens).registrarSeNovo(eq(7L), eq(false), eq("Olá!"), eq("WA-ECO-1"), eq(true), any());
    }

    @Test
    void webhookComWaIdDuplicadoNoInsertIdempotenteNaoAbreCardNemMudaConsentimento() throws Exception {
        var m = montar();
        when(m.mensagens.registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any())).thenReturn(0);
        Cliente maria = mock(Cliente.class);
        when(maria.getId()).thenReturn(42L);
        when(m.clientes.porWhatsapp("5586981640402")).thenReturn(Optional.of(maria));
        when(m.clientes.deWhatsapp("5586981640402", "Maria")).thenReturn(maria);

        m.servico.receber(webhook("quero orçamento de drone"));

        verify(m.orcamentos, never()).abrirDoWhatsapp(any(), any(), any());
        verify(maria, never()).consentimento(anyBoolean(), any());
    }
}
