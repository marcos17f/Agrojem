package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.RegraException;
import com.fasterxml.jackson.databind.JsonNode;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/** Envio e conexão pela Evolution API. URL em branco = desligado (dev não quebra). */
@Service
public class EvolutionService {
    private static final Logger log = LoggerFactory.getLogger(EvolutionService.class);
    private final EvolutionProps props;
    private final RestClient http;

    EvolutionService(EvolutionProps props, RestClient.Builder builder) {
        this.props = props;
        if (props.url() != null && !props.url().isBlank()) {
            // HTTP/1.1 fixo: em http:// o Java tenta subir para HTTP/2 (h2c) e servidores Node (Next, Evolution) derrubam a conexão
            var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1)
                    .connectTimeout(Duration.ofSeconds(5)).build());
            factory.setReadTimeout(Duration.ofSeconds(20)); // cobre delayDigitando (até 8 s) + latência da Evolution
            this.http = builder.baseUrl(props.url()).requestFactory(factory).build();
        } else {
            this.http = null;
        }
    }

    public boolean configurado() {
        return http != null;
    }

    public String servidor() {
        return props.url();
    }

    public String instancia() {
        return props.instance();
    }

    /**
     * Manda uma mensagem de texto para um número já normalizado (55 + DDD + número).
     * Devolve o id da mensagem no WhatsApp (key.id), ou null se a Evolution não informar — serve para o
     * eco do webhook (fromMe) não gravar a mesma mensagem duas vezes.
     */
    String enviarTexto(String numero, String texto) {
        exigirConfigurado();
        try {
            JsonNode resposta = http.post().uri("/message/sendText/{instancia}", props.instance())
                    .header("apikey", props.apiKey())
                    .body(Map.of("number", numero, "text", texto, "delay", MensagemOrcamento.delayDigitando(texto.length())))
                    .retrieve().body(JsonNode.class);
            return resposta == null ? null : resposta.path("key").path("id").asText(null);
        } catch (RuntimeException e) {
            log.warn("Falha ao enviar mensagem na Evolution: {}", e.toString());
            throw new RegraException(HttpStatus.BAD_GATEWAY, "Não consegui enviar pelo WhatsApp agora. Tente novamente.");
        }
    }

    /** Estado da conexão: "open" (conectado), "connecting", "close" ou "desconhecido". */
    public String estado() {
        return get("/instance/connectionState/{instancia}").path("instance").path("state").asText("desconhecido");
    }

    /** QR em base64 (data URL) para parear, ou null quando já conectado. */
    public String qrCodeBase64() {
        JsonNode n = get("/instance/connect/{instancia}");
        String b64 = n.path("base64").asText(null); // formato "conectando/fechado"
        return b64 != null ? b64 : n.path("qrcode").path("base64").asText(null); // formato aninhado
    }

    /** Desconecta o aparelho da instância (logout): depois dá para parear outro número pelo QR. */
    public void desconectar() {
        exigirConfigurado();
        try {
            http.delete().uri("/instance/logout/{instancia}", props.instance()).header("apikey", props.apiKey()).retrieve().toBodilessEntity();
        } catch (RuntimeException e) {
            log.warn("Falha ao desconectar a Evolution: {}", e.toString());
            throw new RegraException(HttpStatus.BAD_GATEWAY, "Não consegui desconectar agora.");
        }
    }

    /**
     * URL da foto de perfil do WhatsApp (temporária, assinada pelo WhatsApp), ou null se o contato não tem foto,
     * esconde pela privacidade ou a Evolution falhou. Nunca lança: foto é enfeite, não pode quebrar o chat.
     */
    public String fotoPerfil(String numero) {
        if (http == null) return null;
        try {
            JsonNode n = http.post().uri("/chat/fetchProfilePictureUrl/{instancia}", props.instance())
                    .header("apikey", props.apiKey())
                    .body(Map.of("number", numero))
                    .retrieve().body(JsonNode.class);
            String url = n == null ? null : n.path("profilePictureUrl").asText(null);
            return url != null && url.startsWith("https://") ? url : null;
        } catch (RuntimeException e) {
            log.warn("Falha ao buscar foto de perfil na Evolution: {}", e.toString());
            return null;
        }
    }

    private JsonNode get(String uri) {
        exigirConfigurado();
        try {
            return http.get().uri(uri, props.instance()).header("apikey", props.apiKey()).retrieve().body(JsonNode.class);
        } catch (RuntimeException e) {
            log.warn("Falha ao chamar a Evolution ({}): {}", uri, e.toString());
            throw new RegraException(HttpStatus.BAD_GATEWAY, "Não consegui falar com a Evolution agora.");
        }
    }

    private void exigirConfigurado() {
        if (http == null) throw new RegraException(HttpStatus.SERVICE_UNAVAILABLE, "WhatsApp não está configurado.");
    }
}
