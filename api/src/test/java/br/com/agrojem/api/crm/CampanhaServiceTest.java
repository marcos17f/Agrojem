package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import br.com.agrojem.api.comum.RegraException;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionOperations;

/** Montagem da mensagem de campanha (LGPD) e proteção de polling no banco quando não há campanha ativa. */
class CampanhaServiceTest {

    @Test
    void trocaNomeEAcrescentaSaida() {
        String m = CampanhaService.montar("Oi {nome}, promoção boa!", "Carlos Eduardo Mendes");
        assertThat(m).startsWith("Oi Carlos, promoção boa!");
        assertThat(m).contains("responda SAIR");
    }

    @Test
    void semNomeNaoQuebra() {
        String m = CampanhaService.montar("Promoção para todos!", "");
        assertThat(m).startsWith("Promoção para todos!");
        assertThat(m).contains("responda SAIR");
    }

    @Test
    void semCampanhaAtivaNaoConsultaBancoNosCiclosSeguintes() {
        CampanhaRepository campanhas = mock(CampanhaRepository.class);
        CampanhaDestinatarioRepository destinatarios = mock(CampanhaDestinatarioRepository.class);
        ClienteRepository clientes = mock(ClienteRepository.class);
        ConfiguracaoCrmRepository configuracoes = mock(ConfiguracaoCrmRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        EvolutionService evolution = mock(EvolutionService.class);

        TransactionOperations tx = mock(TransactionOperations.class);
        when(tx.execute(any())).thenAnswer(inv -> ((TransactionCallback<?>) inv.getArgument(0)).doInTransaction(null));
        when(campanhas.existsByStatus(StatusCampanha.ENVIANDO)).thenReturn(false);

        CampanhaService servico = new CampanhaService(campanhas, destinatarios, clientes, configuracoes, mensagens, evolution, tx, 200);
        servico.rodar();
        servico.rodar();
        servico.rodar();

        verify(tx, times(1)).execute(any()); // nos ciclos seguintes nem abre transação no banco (protege o Neon Free)
        verify(campanhas, times(1)).existsByStatus(StatusCampanha.ENVIANDO);
        verifyNoInteractions(destinatarios, configuracoes, mensagens, evolution);
    }

    private static ConfiguracaoCrm expedienteSempreAberto() {
        ConfiguracaoCrm cfg = new ConfiguracaoCrm();
        var todos = java.util.stream.IntStream.rangeClosed(1, 7)
                .mapToObj(d -> new ConfiguracaoCrm.Expediente(d, "00:00", "23:59")).toList();
        ReflectionTestUtils.setField(cfg, "expediente", todos);
        return cfg;
    }

    private static TransactionOperations rastreadorTx(AtomicBoolean emTransacao) {
        return new TransactionOperations() {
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
    }

    @Test
    void falhaNaEvolutionMarcaDestinatarioComoFalhoForaDaTransacaoENaoReenvia() {
        CampanhaRepository campanhas = mock(CampanhaRepository.class);
        CampanhaDestinatarioRepository destinatarios = mock(CampanhaDestinatarioRepository.class);
        ClienteRepository clientes = mock(ClienteRepository.class);
        ConfiguracaoCrmRepository configuracoes = mock(ConfiguracaoCrmRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        EvolutionService evolution = mock(EvolutionService.class);

        Campanha campanha = new Campanha("Promoção Safra", "Oi {nome}!", 1);
        ReflectionTestUtils.setField(campanha, "id", 10L);
        Cliente cliente = new Cliente("Carlos Silva", "5589981350004", "Bom Jesus", Origem.SITE);
        ReflectionTestUtils.setField(cliente, "id", 20L);
        cliente.consentimento(true, "site");
        CampanhaDestinatario dest = new CampanhaDestinatario(campanha, cliente);
        ReflectionTestUtils.setField(dest, "id", 30L);

        AtomicBoolean emTransacao = new AtomicBoolean(false);
        when(campanhas.existsByStatus(StatusCampanha.ENVIANDO)).thenReturn(true);
        when(configuracoes.atual()).thenReturn(expedienteSempreAberto());
        when(campanhas.proximaParaEnviar(any(), any())).thenReturn(Optional.of(campanha));
        when(destinatarios.countByEnviadaEmGreaterThanEqualAndErroIsNull(any())).thenReturn(0L);
        // 1º ciclo: retorna pendente; 2º ciclo: já foi reservado (enviadaEm != null), fila vazia
        when(destinatarios.proximoPendente(eq(10L), any())).thenReturn(Optional.of(dest), Optional.empty());
        when(destinatarios.findById(30L)).thenReturn(Optional.of(dest));
        when(evolution.enviarTexto(any(), any())).thenAnswer(inv -> {
            assertThat(emTransacao.get()).as("Evolution não pode rodar dentro de transação").isFalse();
            throw new RegraException(HttpStatus.BAD_GATEWAY, "Evolution fora do ar");
        });

        CampanhaService servico = new CampanhaService(
                campanhas, destinatarios, clientes, configuracoes, mensagens, evolution, rastreadorTx(emTransacao), 200);
        servico.rodar();
        servico.rodar();

        verify(evolution, times(1)).enviarTexto(eq("5589981350004"), any());
        verify(campanhas, never()).incrementarEnviados(anyLong());
        verify(mensagens, never()).registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any());
        assertThat(ReflectionTestUtils.getField(dest, "enviadaEm")).isNotNull();
        assertThat(ReflectionTestUtils.getField(dest, "erro")).isEqualTo("Evolution fora do ar");
    }

    @Test
    void envioComSucessoChamaEvolutionForaDaTransacaoERegistraIdempotente() {
        CampanhaRepository campanhas = mock(CampanhaRepository.class);
        CampanhaDestinatarioRepository destinatarios = mock(CampanhaDestinatarioRepository.class);
        ClienteRepository clientes = mock(ClienteRepository.class);
        ConfiguracaoCrmRepository configuracoes = mock(ConfiguracaoCrmRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        EvolutionService evolution = mock(EvolutionService.class);

        Campanha campanha = new Campanha("Promoção Safra", "Oi {nome}!", 1);
        ReflectionTestUtils.setField(campanha, "id", 10L);
        Cliente cliente = new Cliente("Carlos Silva", "5589981350004", "Bom Jesus", Origem.SITE);
        ReflectionTestUtils.setField(cliente, "id", 20L);
        cliente.consentimento(true, "site");
        CampanhaDestinatario dest = new CampanhaDestinatario(campanha, cliente);
        ReflectionTestUtils.setField(dest, "id", 30L);

        AtomicBoolean emTransacao = new AtomicBoolean(false);
        when(campanhas.existsByStatus(StatusCampanha.ENVIANDO)).thenReturn(true);
        when(configuracoes.atual()).thenReturn(expedienteSempreAberto());
        when(campanhas.proximaParaEnviar(any(), any())).thenReturn(Optional.of(campanha));
        when(destinatarios.countByEnviadaEmGreaterThanEqualAndErroIsNull(any())).thenReturn(0L);
        when(destinatarios.proximoPendente(eq(10L), any())).thenReturn(Optional.of(dest));
        when(evolution.enviarTexto(any(), any())).thenAnswer(inv -> {
            assertThat(emTransacao.get()).as("Evolution não pode rodar dentro de transação").isFalse();
            return "WA-DUP-1";
        });
        when(mensagens.registrarSeNovo(anyLong(), anyBoolean(), any(), any(), anyBoolean(), any())).thenReturn(0); // eco chegou antes

        CampanhaService servico = new CampanhaService(
                campanhas, destinatarios, clientes, configuracoes, mensagens, evolution, rastreadorTx(emTransacao), 200);
        servico.rodar();

        verify(mensagens).registrarSeNovo(eq(20L), eq(false), any(), eq("WA-DUP-1"), eq(true), any());
        verify(campanhas).incrementarEnviados(10L);
    }
}
