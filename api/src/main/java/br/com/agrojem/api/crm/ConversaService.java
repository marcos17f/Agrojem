package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.MensagemWhatsappRepository.ConversaView;
import br.com.agrojem.api.usuario.Usuario;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Caixa de WhatsApp: recebe pelo webhook (entrada), lista conversas, mostra histórico e responde (saída). */
@Service
public class ConversaService {
    private final MensagemWhatsappRepository mensagens;
    private final ClienteService clientes;
    private final EvolutionService evolution;
    private final EvolutionProps props;
    private final Logado logado;

    ConversaService(MensagemWhatsappRepository mensagens, ClienteService clientes, EvolutionService evolution,
                    EvolutionProps props, Logado logado) {
        this.mensagens = mensagens;
        this.clientes = clientes;
        this.evolution = evolution;
        this.props = props;
        this.logado = logado;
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

    /** O que interessa de uma mensagem recebida. */
    record Recebida(String numero, String nome, String texto, String waId) {}

    @Transactional(readOnly = true)
    public List<ConversaDto> conversas() {
        Usuario u = logado.usuario();
        return mensagens.conversas(Logado.admin(u) ? 0 : u.getId()).stream().map(ConversaDto::de).toList();
    }

    @Transactional
    public List<MensagemDto> historico(long clienteId) {
        Usuario u = logado.usuario();
        clientes.visivel(clienteId, u); // confere permissão (lança se não for dele)
        mensagens.marcarLidas(clienteId);
        return mensagens.findByClienteIdOrderByCriadaEmAsc(clienteId).stream().map(MensagemDto::de).toList();
    }

    @Transactional
    public void responder(long clienteId, String texto) {
        Usuario u = logado.usuario();
        Cliente c = clientes.visivel(clienteId, u);
        String numero = Whatsapp.normalizar(c.getWhatsapp());
        if (numero == null) throw new RegraException(HttpStatus.UNPROCESSABLE_ENTITY, "Cliente sem WhatsApp válido.");
        evolution.enviarTexto(numero, texto);
        mensagens.save(new MensagemWhatsapp(c, false, texto, null, true));
    }

    /** Webhook MESSAGES_UPSERT da Evolution. Só aceita se a instância (e a apikey, se vier) baterem com as nossas. */
    @Transactional
    public void receber(JsonNode body) {
        // guarda: instância e apikey do corpo têm que bater com as nossas (webhook é público; a apikey é obrigatória)
        String apikey = body.path("apikey").asText(null);
        if (apikey == null || !apikey.equals(props.apiKey()) || !props.instance().equals(body.path("instance").asText())) return;
        extrair(body.path("data")).ifPresent(r -> {
            if (r.waId() != null && mensagens.existsByWaId(r.waId())) return; // já gravada
            String numero = Whatsapp.normalizar(r.numero());
            if (numero == null) return;
            Cliente c = clientes.deWhatsapp(numero, r.nome());
            mensagens.save(new MensagemWhatsapp(c, true, r.texto(), r.waId(), false));
            if (r.texto().trim().equalsIgnoreCase("SAIR")) c.consentimento(false, "whatsapp"); // opt-out de promoções (LGPD)
        });
    }

    /** Pura (testável): tira número, nome, texto e id do payload. Ignora o que a loja enviou, grupos e não-texto. */
    static Optional<Recebida> extrair(JsonNode data) {
        JsonNode key = data.path("key");
        if (key.path("fromMe").asBoolean(false)) return Optional.empty(); // enviada pela própria loja
        String jid = key.path("remoteJid").asText("");
        if (jid.endsWith("@g.us")) return Optional.empty(); // grupo: não responde
        String numero = jid.replaceAll("@.*", "").replaceAll("\\D", "");
        if (numero.isBlank()) return Optional.empty();
        JsonNode msg = data.path("message");
        String texto = msg.path("conversation").asText(null);
        if (texto == null) texto = msg.path("extendedTextMessage").path("text").asText(null);
        if (texto == null || texto.isBlank()) return Optional.empty(); // só texto por enquanto
        String nome = data.path("pushName").asText(null);
        String waId = key.path("id").asText(null);
        return Optional.of(new Recebida(numero, nome, texto, waId));
    }
}
