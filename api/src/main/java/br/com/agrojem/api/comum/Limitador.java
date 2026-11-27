package br.com.agrojem.api.comum;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Rate limit por IP em janela fixa. O IP nunca é guardado puro: vira HMAC-SHA256 com segredo e fica só na memória.
 * shortcut: memória de uma instância só; com mais de uma réplica da API, trocar por Redis/Bucket4j.
 */
@Component
public class Limitador {
    private record Janela(Instant inicio, int contagem) {}

    private final Map<String, Janela> janelas = new ConcurrentHashMap<>();
    private final SecretKeySpec chave;
    private final byte[] segredoProxy;

    public Limitador(AppProps props) {
        this.chave = new SecretKeySpec(props.ipSegredo().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.segredoProxy = props.revalidateSecret().getBytes(StandardCharsets.UTF_8);
    }

    /**
     * IP de quem chamou. Atrás do site (Vercel) o IP da conexão é sempre o do proxy, então o site manda o IP real em
     * {@code x-ip-cliente} junto com o segredo compartilhado em {@code x-proxy-segredo}. Sem o segredo certo, vale o IP da conexão.
     */
    public String ip(HttpServletRequest req) {
        String ipReal = req.getHeader("x-ip-cliente");
        String segredo = req.getHeader("x-proxy-segredo");
        if (ipReal != null && !ipReal.isBlank() && segredo != null
                && MessageDigest.isEqual(segredo.getBytes(StandardCharsets.UTF_8), segredoProxy)) {
            return ipReal.trim();
        }
        return req.getRemoteAddr();
    }

    /** Lança 429 se a ação (ex.: "login") passou de {@code limite} chamadas por {@code janela} para esse IP. */
    public void verificar(String acao, String ip, int limite, Duration janela) {
        Instant agora = Instant.now();
        Janela j = janelas.compute(acao + ":" + hash(ip), (k, atual) ->
                atual == null || atual.inicio().plus(janela).isBefore(agora)
                        ? new Janela(agora, 1)
                        : new Janela(atual.inicio(), atual.contagem() + 1));
        if (j.contagem() > limite) {
            throw new RegraException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde alguns minutos e tente de novo.");
        }
    }

    public void limpar(String acao, String ip) {
        janelas.remove(acao + ":" + hash(ip));
    }

    @Scheduled(fixedRate = 3_600_000)
    void descartarAntigas() {
        Instant corte = Instant.now().minus(Duration.ofDays(1));
        janelas.values().removeIf(j -> j.inicio().isBefore(corte));
    }

    private String hash(String ip) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(chave);
            return HexFormat.of().formatHex(mac.doFinal(ip.getBytes(StandardCharsets.UTF_8)), 0, 16);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
