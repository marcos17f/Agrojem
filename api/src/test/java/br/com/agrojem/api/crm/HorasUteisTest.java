package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.agrojem.api.crm.ConfiguracaoCrm.Expediente;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class HorasUteisTest {
    /** Seg a sex 07:30–18:00 e sábado 07:30–12:00 (o padrão da migração V4). */
    private static final List<Expediente> LOJA = List.of(
            new Expediente(1, "07:30", "18:00"), new Expediente(2, "07:30", "18:00"), new Expediente(3, "07:30", "18:00"),
            new Expediente(4, "07:30", "18:00"), new Expediente(5, "07:30", "18:00"), new Expediente(6, "07:30", "12:00"));

    private static Instant em(String dataHora) {
        return LocalDateTime.parse(dataHora).atZone(HorasUteis.FUSO).toInstant();
    }

    @Test
    void dentroDoMesmoDia() {
        // 2026-11-11 é quarta-feira
        assertThat(HorasUteis.entre(em("2026-11-11T09:00"), em("2026-11-11T11:30"), LOJA)).isEqualTo(Duration.ofMinutes(150));
    }

    @Test
    void pedidoDeMadrugadaSoContaDepoisQueALojaAbre() {
        assertThat(HorasUteis.entre(em("2026-11-11T02:00"), em("2026-11-11T08:30"), LOJA)).isEqualTo(Duration.ofHours(1));
    }

    @Test
    void sextaANoiteAteSegundaCedoContaOSabadoDeManha() {
        // sexta 17:00 → segunda 08:30: 1 h na sexta + 4h30 no sábado + 1 h na segunda; domingo não conta
        assertThat(HorasUteis.entre(em("2026-11-13T17:00"), em("2026-11-16T08:30"), LOJA))
                .isEqualTo(Duration.ofHours(6).plusMinutes(30));
    }

    @Test
    void domingoInteiroNaoConta() {
        assertThat(HorasUteis.entre(em("2026-11-15T08:00"), em("2026-11-15T20:00"), LOJA)).isEqualTo(Duration.ZERO);
    }

    @Test
    void fimAntesDoInicioEZero() {
        assertThat(HorasUteis.entre(em("2026-11-11T10:00"), em("2026-11-11T09:00"), LOJA)).isEqualTo(Duration.ZERO);
    }

    @Test
    void identificaSeMomentoEstaDentroDoExpediente() {
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-11T07:30"), LOJA)).isTrue();
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-11T14:00"), LOJA)).isTrue();
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-11T07:29"), LOJA)).isFalse();
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-11T18:00"), LOJA)).isFalse();
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-11T00:05"), LOJA)).isFalse();
        assertThat(HorasUteis.dentroDoExpediente(em("2026-11-15T10:00"), LOJA)).isFalse(); // domingo
    }
}
