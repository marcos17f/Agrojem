package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Montagem da mensagem de campanha: troca {nome} e sempre acrescenta a saída (LGPD). */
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
}
