package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.agrojem.api.crm.Orcamento.Item;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Lógica humanizada da mensagem: saudação por hora, "digitando" limitado e o texto da proposta. */
class MensagemOrcamentoTest {

    @Test
    void saudacaoVariaComAHora() {
        assertThat(MensagemOrcamento.saudacao(LocalTime.of(9, 0))).isEqualTo("Bom dia");
        assertThat(MensagemOrcamento.saudacao(LocalTime.of(14, 0))).isEqualTo("Boa tarde");
        assertThat(MensagemOrcamento.saudacao(LocalTime.of(20, 0))).isEqualTo("Boa noite");
    }

    @Test
    void delayFicaEntre1500e8000() {
        assertThat(MensagemOrcamento.delayDigitando(5)).isEqualTo(1500);      // curto: piso
        assertThat(MensagemOrcamento.delayDigitando(100)).isEqualTo(4000);    // 100 * 40
        assertThat(MensagemOrcamento.delayDigitando(10_000)).isEqualTo(8000); // longo: teto
    }

    @Test
    void propostaUsaPrimeiroNomeValorEItens() {
        String texto = MensagemOrcamento.proposta(
                "João da Silva",
                List.of(new Item("drone-t40", "Drone T40", 2), new Item(null, "Bateria", 1)),
                new BigDecimal("1234.50"),
                LocalDate.of(2026, 11, 20),
                LocalTime.of(10, 0));
        assertThat(texto).contains("Bom dia, João!");
        assertThat(texto).contains("2x Drone T40").contains("1x Bateria");
        assertThat(texto).contains("1.234,50"); // moeda pt-BR
        assertThat(texto).contains("20/11/2026");
    }

    @Test
    void lembreteUsaPrimeiroNomeEValidade() {
        String texto = MensagemOrcamento.lembrete("Maria Souza", LocalDate.of(2026, 11, 25), LocalTime.of(15, 0));
        assertThat(texto).contains("Boa tarde, Maria!");
        assertThat(texto).contains("25/11/2026");
        assertThat(texto).doesNotContain("Souza"); // só o primeiro nome
    }
}
