package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class WhatsappTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "(00) 90000-0001|5500900000001",
            "00900000001|5500900000001",
            "+55 00 90000-0001|5500900000001",
            "5500900000001|5500900000001",
            "55 (00) 9 0000-0001|5500900000001",
            "(00) 3000-0001|550030000001", // fixo: 10 dígitos
            "55991234567|5555991234567"    // DDD 55 sem DDI: 11 dígitos = nacional
    })
    void variacoesDoMesmoNumeroViramUmaSo(String digitado, String esperado) {
        assertThat(Whatsapp.normalizar(digitado)).isEqualTo(esperado);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"123", "900000001", "4400900000001", "550090000000100", "abc"})
    void invalidoVoltaNull(String digitado) {
        assertThat(Whatsapp.normalizar(digitado)).isNull();
    }
}
