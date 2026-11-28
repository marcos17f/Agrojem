package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.MensagemWhatsappRepository.ConversaView;
import br.com.agrojem.api.usuario.Usuario;
import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.text.Normalizer;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

/** Caixa de WhatsApp: recebe pelo webhook (entrada), lista conversas, mostra histórico e responde (saída). */
@Service
public class ConversaService {
    private static final Logger log = LoggerFactory.getLogger(ConversaService.class);

    private final MensagemWhatsappRepository mensagens;
    private final ClienteService clientes;
    private final EvolutionService evolution;
    private final EvolutionProps props;
    private final Logado logado;
    private final OrcamentoService orcamentos;
    private final TransactionOperations tx;

    ConversaService(MensagemWhatsappRepository mensagens, ClienteService clientes, EvolutionService evolution,
                    EvolutionProps props, Logado logado, OrcamentoService orcamentos, TransactionOperations tx) {
        this.mensagens = mensagens;
        this.clientes = clientes;
        this.evolution = evolution;
        this.props = props;
        this.logado = logado;
        this.orcamentos = orcamentos;
        this.tx = tx;
    }

    public record ConversaDto(Long clienteId, String nome, String whatsapp, String ultimoTexto, Instant ultimoEm, long naoLidas) {
        static ConversaDto de(ConversaView v) {
            return new ConversaDto(v.getClienteId(), v.getNome(), v.getWhatsapp(), v.getUltimoTexto(),
                    v.getUltimoEm(), v.getNaoLidas());
        }
    }

    public record MensagemDto(boolean entrada, String texto, Instant em) {
        static MensagemDto de(MensagemWhatsapp m) {
            return new MensagemDto(m.isEntrada(), m.getTexto(), m.getCriadaEm());
        }
    }

    /** O que interessa de uma mensagem do webhook. daLoja = enviada pelo número da loja (fromMe). */
    record Recebida(String numero, String nome, String texto, String waId, boolean daLoja) {}

    /** Janela para reconhecer o eco de uma mensagem que o próprio sistema gravou sem id. */
    private static final Duration ECO_JANELA = Duration.ofMinutes(2);

    /** A URL que o WhatsApp devolve é assinada e expira em alguns dias; 6 h fica bem dentro disso. */
    private static final Duration FOTO_VALIDADE = Duration.ofHours(6);
    private static final int FOTOS_MAXIMO = 500;
    private record FotoEmCache(String url, Instant valeAte) {}
    private final Map<String, FotoEmCache> fotos = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public List<ConversaDto> conversas() {
        Usuario u = logado.usuario();
        return mensagens.conversas(Logado.admin(u) ? 0 : u.getId()).stream().map(ConversaDto::de).toList();
    }

    @Transactional
    public List<MensagemDto> historico(long clienteId) {
        Usuario u = logado.usuario();
        clientes.visivel(clienteId, u); // confere permissão (lança se não for dele)
        // evita executar UPDATE no polling de 10 s quando não há mensagens não lidas
        if (mensagens.existsByClienteIdAndEntradaTrueAndLidaFalse(clienteId)) {
            mensagens.marcarLidas(clienteId);
        }
        return mensagens.findTop200ByClienteIdOrderByCriadaEmDesc(clienteId).reversed()
                .stream().map(MensagemDto::de).toList();
    }

    /**
     * Foto de perfil do WhatsApp do cliente (ou null). Guardada em memória por algumas horas — inclusive o "sem foto" —
     * para não consultar o WhatsApp a cada abertura do painel (menos carga e menos risco de bloqueio do número).
     * Sem @Transactional: não prende conexão do pool Hikari durante a chamada HTTP para a Evolution.
     */
    public String foto(long clienteId) {
        String numero = tx.execute(s -> {
            Cliente c = clientes.visivel(clienteId, logado.usuario());
            return Whatsapp.normalizar(c.getWhatsapp());
        });
        if (numero == null || !evolution.configurado()) return null;
        Instant agora = Instant.now();
        FotoEmCache f = fotos.get(numero);
        if (f != null && f.valeAte().isAfter(agora)) return f.url();
        String url = evolution.fotoPerfil(numero);
        if (fotos.size() >= FOTOS_MAXIMO) {
            fotos.values().removeIf(v -> !v.valeAte().isAfter(agora));
            if (fotos.size() >= FOTOS_MAXIMO) fotos.clear();
        }
        fotos.put(numero, new FotoEmCache(url, agora.plus(FOTO_VALIDADE)));
        return url;
    }

    /** Sem @Transactional: envia na Evolution fora da transação e grava de forma idempotente (ON CONFLICT wa_id). */
    public void responder(long clienteId, String texto) {
        String numero = tx.execute(s -> {
            Cliente c = clientes.visivel(clienteId, logado.usuario());
            String n = Whatsapp.normalizar(c.getWhatsapp());
            if (n == null) throw new RegraException(HttpStatus.UNPROCESSABLE_ENTITY, "Cliente sem WhatsApp válido.");
            return n;
        });
        String waId = evolution.enviarTexto(numero, texto);
        tx.executeWithoutResult(s -> mensagens.registrarSeNovo(clienteId, false, texto, truncar(waId, 128), true, Instant.now()));
    }

    /** Limpa o histórico do chat e o cache de fotos (usado ao desconectar o WhatsApp; clientes e orçamentos continuam salvos). */
    @Transactional
    public void limparTudo() {
        mensagens.deleteAllInBatch();
        fotos.clear();
    }

    /** Webhook MESSAGES_UPSERT da Evolution. Só aceita se a instância e a apikey configuradas baterem com as da loja. */
    @Transactional
    public void receber(JsonNode body) {
        if (!webhookAutorizado(body, props.apiKey(), props.instance())) {
            log.warn("Webhook WhatsApp recusado: instância ou chave inválida.");
            return;
        }
        if (!eventoPermitido(body)) return;
        extrair(body.path("data")).ifPresent(r -> {
            if (r.waId() != null && mensagens.existsByWaId(r.waId())) return; // atalho rápido antes de travar
            String numero = Whatsapp.normalizar(r.numero());
            if (numero == null) return;
            clientes.travarWhatsapp(numero); // serializa mensagens simultâneas do mesmo número (evita cliente/card duplicado)
            if (r.daLoja()) {
                registrarEnviadaPelaLoja(numero, r);
                return;
            }
            // o número da loja também recebe conversa pessoal e spam: desconhecido só vira cliente se pedir atendimento
            if (clientes.porWhatsapp(numero).isEmpty() && !pedeAtendimento(r.texto())) return;
            Cliente c = clientes.deWhatsapp(numero, r.nome());
            if (mensagens.registrarSeNovo(c.getId(), true, r.texto(), r.waId(), false, Instant.now()) == 0) return;
            if (pedeSaida(r.texto())) c.consentimento(false, "whatsapp"); // opt-out de promoções (LGPD)
            if (pedeAtendimento(r.texto())) orcamentos.abrirDoWhatsapp(c, frenteDe(r.texto()), r.texto().trim());
        });
    }

    /** Pura (testável): quando o campo "event" vem no payload, aceita apenas messages.upsert / MESSAGES_UPSERT. */
    static boolean eventoPermitido(JsonNode body) {
        String ev = body.path("event").asText(null);
        if (ev == null || ev.isBlank()) return true;
        return "messages.upsert".equals(ev.trim().toLowerCase(Locale.ROOT).replace('_', '.'));
    }

    static String truncar(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    /** Pura (testável): drone → DRONES; irrigação → IRRIGACAO; o resto cai na Gurguéia (loja geral), como a categoria padrão. */
    static Frente frenteDe(String texto) {
        String t = simples(texto);
        if (Stream.of("drone", "dji", "agras", "mavic").anyMatch(t::contains)) return Frente.DRONES;
        if (Stream.of("irrigacao", "pivo", "bomba", "aspersor", "gotejamento").anyMatch(t::contains)) return Frente.IRRIGACAO;
        return Frente.GURGUEIA;
    }

    /** shortcut: lista fixa no código; se a loja quiser mexer sozinha, mover para a configuração do CRM. */
    private static final List<String> PALAVRAS_DE_ATENDIMENTO = List.of(
            "orcamento", "cotacao", "preco", "valor", "quanto", "comprar", "catalogo", "produto",
            "drone", "irrigacao", "pivo", "bomba", "aspersor", "gotejamento");

    /** Pura (testável): sem acento e em minúsculas, para "Orçamento", "ORCAMENTO" e "orçamento" valerem igual. */
    private static String simples(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    /** Pura (testável): a mensagem pede orçamento, preço ou produto? */
    static boolean pedeAtendimento(String texto) {
        String t = simples(texto);
        return PALAVRAS_DE_ATENDIMENTO.stream().anyMatch(t::contains);
    }

    /** Pura (testável): "SAIR", "sair.", "Parar de enviar", "pare" ou "STOP" no começo da mensagem tiram a pessoa das campanhas. */
    static boolean pedeSaida(String texto) {
        String primeira = simples(texto).replaceFirst("^[^a-z]+", "").split("[^a-z]+", 2)[0];
        return Set.of("sair", "parar", "pare", "stop").contains(primeira);
    }

    /** Pura (testável): exige apikey e instância configuradas (não vazias) e compara o segredo em tempo constante. */
    static boolean webhookAutorizado(JsonNode body, String chaveEsperada, String instanciaEsperada) {
        if (chaveEsperada == null || chaveEsperada.isBlank() || instanciaEsperada == null || instanciaEsperada.isBlank()) return false;
        String apikey = body.path("apikey").asText(null);
        String instancia = body.path("instance").asText(null);
        if (apikey == null || !instanciaEsperada.equals(instancia)) return false;
        return MessageDigest.isEqual(apikey.getBytes(StandardCharsets.UTF_8), chaveEsperada.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Resposta que a loja mandou fora do painel (celular / WhatsApp Web): entra no chat como saída.
     * Só para quem já é cliente — o celular da loja também tem conversas pessoais, que não viram cadastro.
     */
    private void registrarEnviadaPelaLoja(String numero, Recebida r) {
        clientes.porWhatsapp(numero).ifPresent(c -> {
            // eco de algo que o próprio sistema acabou de enviar e gravou sem id: não duplica
            if (mensagens.existsByClienteIdAndEntradaFalseAndTextoAndCriadaEmAfter(
                    c.getId(), r.texto(), Instant.now().minus(ECO_JANELA))) return;
            mensagens.registrarSeNovo(c.getId(), false, r.texto(), r.waId(), true, Instant.now());
        });
    }

    /** Pura (testável): tira número, nome, texto, id e se foi a loja que mandou. Ignora grupos, status e não-texto. */
    static Optional<Recebida> extrair(JsonNode data) {
        JsonNode key = data.path("key");
        boolean daLoja = key.path("fromMe").asBoolean(false);
        String jid = key.path("remoteJid").asText("");
        if (jid.endsWith("@lid")) jid = key.path("remoteJidAlt").asText(""); // @lid é um id interno do WhatsApp; o telefone vem em remoteJidAlt
        if (jid.endsWith("@g.us") || jid.endsWith("@broadcast")) return Optional.empty(); // grupo / status: fora do chat
        String numero = jid.replaceAll("@.*", "").replaceAll("\\D", "");
        if (numero.isBlank()) return Optional.empty();
        JsonNode msg = data.path("message");
        String texto = msg.path("conversation").asText(null);
        if (texto == null) texto = msg.path("extendedTextMessage").path("text").asText(null);
        if (texto == null || texto.isBlank()) return Optional.empty(); // só texto por enquanto
        String nome = daLoja ? null : data.path("pushName").asText(null); // na enviada, pushName é o nome da própria loja
        String waId = truncar(key.path("id").asText(null), 128);
        return Optional.of(new Recebida(numero, nome, texto, waId, daLoja));
    }
}
