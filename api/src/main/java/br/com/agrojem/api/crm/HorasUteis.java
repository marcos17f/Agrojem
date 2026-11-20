package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.ConfiguracaoCrm.Expediente;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

/** Tempo dentro do expediente da loja: o relógio do "esfriando" não corre de noite, no domingo nem fora do horário. */
public final class HorasUteis {
    public static final ZoneId FUSO = ZoneId.of("America/Fortaleza");
    /** Mais que isso já passou de qualquer prazo do funil: não precisa contar dia a dia. */
    private static final int DIAS_MAXIMOS = 60;

    private HorasUteis() {}

    public static Duration entre(Instant inicio, Instant fim, List<Expediente> expediente) {
        if (!fim.isAfter(inicio)) return Duration.ZERO;
        ZonedDateTime a = inicio.atZone(FUSO);
        ZonedDateTime b = fim.atZone(FUSO);
        Duration total = Duration.ZERO;
        LocalDate dia = a.toLocalDate();
        for (int i = 0; !dia.isAfter(b.toLocalDate()) && i <= DIAS_MAXIMOS; i++, dia = dia.plusDays(1)) {
            for (Expediente e : expediente) {
                if (e.dia() != dia.getDayOfWeek().getValue()) continue;
                ZonedDateTime abre = dia.atTime(LocalTime.parse(e.inicio())).atZone(FUSO);
                ZonedDateTime fecha = dia.atTime(LocalTime.parse(e.fim())).atZone(FUSO);
                ZonedDateTime de = a.isAfter(abre) ? a : abre;
                ZonedDateTime ate = b.isBefore(fecha) ? b : fecha;
                if (ate.isAfter(de)) total = total.plus(Duration.between(de, ate));
            }
        }
        return total;
    }

    /** Informa se {@code momento} cai dentro de algum intervalo configurado no expediente da loja. */
    public static boolean dentroDoExpediente(Instant momento, List<Expediente> expediente) {
        ZonedDateTime agora = momento.atZone(FUSO);
        int dia = agora.getDayOfWeek().getValue();
        LocalTime hora = agora.toLocalTime();
        for (Expediente e : expediente) {
            if (e.dia() != dia) continue;
            LocalTime abre = LocalTime.parse(e.inicio());
            LocalTime fecha = LocalTime.parse(e.fim());
            if (!hora.isBefore(abre) && hora.isBefore(fecha)) return true;
        }
        return false;
    }
}
