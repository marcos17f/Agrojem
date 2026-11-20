package br.com.agrojem.api.evento;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * LGPD (minimização) e tabela que não cresce para sempre: as métricas mostram no máximo 365 dias,
 * então cliques com mais de 400 dias são apagados toda madrugada.
 */
@Component
public class RetencaoCliques {
    static final int DIAS = 400;
    private static final Logger log = LoggerFactory.getLogger(RetencaoCliques.class);
    private final JdbcClient jdbc;

    RetencaoCliques(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Roda às 07:20 (horário da loja, quando a API está acordada no plano grátis). */
    @Scheduled(cron = "0 20 7 * * *", zone = "America/Fortaleza")
    public int apagarAntigos() {
        int apagados = jdbc.sql("DELETE FROM evento_clique WHERE ocorrido_em < now() - make_interval(days => ?)").param(DIAS).update();
        log.info("Retenção: {} clique(s) com mais de {} dias apagado(s).", apagados, DIAS);
        return apagados;
    }
}
