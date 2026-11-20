package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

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

        when(campanhas.existsByStatus(StatusCampanha.ENVIANDO)).thenReturn(false);

        CampanhaService servico = new CampanhaService(campanhas, destinatarios, clientes, configuracoes, mensagens, evolution, 200);
        servico.rodar();
        servico.rodar();
        servico.rodar();

        verify(campanhas, times(1)).existsByStatus(StatusCampanha.ENVIANDO);
        verifyNoInteractions(destinatarios, configuracoes, mensagens, evolution);
    }
}
