package br.com.agrojem.api.comum;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClient;

/**
 * Webhook para o site: POST {SITE_URL}/api/revalidar. Roda só depois do commit (AFTER_COMMIT), em outra thread (@Async),
 * com 3 tentativas. Se o site estiver fora, só registra no log: a próxima alteração revalida de novo.
 */
@Component
public class Revalidacao {
    private static final Logger log = LoggerFactory.getLogger(Revalidacao.class);
    private final RestClient http;
    private final String segredo;

    public Revalidacao(AppProps props, RestClient.Builder builder) {
        // HTTP/1.1 fixo: em http:// o Java tenta subir para HTTP/2 (h2c) e servidores Node (Next, Evolution) derrubam a conexão
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.http = builder.baseUrl(props.siteUrl()).requestFactory(factory).build();
        this.segredo = props.revalidateSecret();
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void aoAlterar(ConteudoAlterado evento) {
        for (int tentativa = 1; tentativa <= 3; tentativa++) {
            try {
                http.post().uri("/api/revalidar/") // barra final: o site usa trailingSlash
                        .header("x-revalidate-secret", segredo)
                        .body(Map.of("tags", evento.tags()))
                        .retrieve().toBodilessEntity();
                return;
            } catch (RuntimeException e) {
                log.warn("Revalidação do site falhou (tentativa {}/3): {}", tentativa, e.getMessage());
                dormir(tentativa * 2000L);
            }
        }
    }

    private static void dormir(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
