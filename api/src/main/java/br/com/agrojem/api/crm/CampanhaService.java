package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.RegraException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Campanhas de WhatsApp. LGPD: só para quem aceitou promoções. Anti-ban: o agendador envia uma por vez,
 * só dentro do expediente da loja, com intervalo sorteado de 15 a 35 s e um teto por dia.
 * Cada mensagem leva a instrução de saída e fica registrada no chat do cliente.
 */
@Service
public class CampanhaService {
    private static final Logger log = LoggerFactory.getLogger(CampanhaService.class);
    private static final String SAIDA = "\n\nPara não receber mais promoções, responda SAIR.";

    private final CampanhaRepository campanhas;
    private final CampanhaDestinatarioRepository destinatarios;
    private final ClienteRepository clientes;
    private final ConfiguracaoCrmRepository configuracoes;
    private final MensagemWhatsappRepository mensagensWhatsapp;
    private final EvolutionService evolution;
    private final int limiteDia;

    /**
     * Evita consultar o Postgres a cada 5 s quando não há campanha em andamento (protege a cota do Neon Free).
     * Começa true para retomar automaticamente uma campanha que estava enviando antes de um reinício da API.
     */
    private final AtomicBoolean podeTerCampanhaAtiva = new AtomicBoolean(true);

    CampanhaService(CampanhaRepository campanhas, CampanhaDestinatarioRepository destinatarios, ClienteRepository clientes,
                    ConfiguracaoCrmRepository configuracoes, MensagemWhatsappRepository mensagensWhatsapp,
                    EvolutionService evolution, @Value("${app.campanhas-limite-dia:200}") int limiteDia) {
        this.campanhas = campanhas;
        this.destinatarios = destinatarios;
        this.clientes = clientes;
        this.configuracoes = configuracoes;
        this.mensagensWhatsapp = mensagensWhatsapp;
        this.evolution = evolution;
        this.limiteDia = limiteDia;
    }

    public record CampanhaDto(Long id, String titulo, StatusCampanha status, int total, int enviados, Instant criadaEm) {
        static CampanhaDto de(Campanha c) {
            return new CampanhaDto(c.getId(), c.getTitulo(), c.getStatus(), c.getTotal(), c.getEnviados(), c.getCriadaEm());
        }
    }

    @Transactional(readOnly = true)
    public List<CampanhaDto> listar() {
        return campanhas.findAllByOrderByIdDesc().stream().map(CampanhaDto::de).toList();
    }

    /** Quantos clientes receberiam a campanha agora. */
    @Transactional(readOnly = true)
    public long destinatarios() {
        return clientes.countByAceitaPromocoesTrueAndArquivadoFalse();
    }

    /** Cria a campanha e enfileira os destinatários. O envio começa sozinho pelo agendador dentro do expediente. */
    @Transactional
    public Campanha criar(String titulo, String texto) {
        if (!evolution.configurado()) throw new RegraException(HttpStatus.SERVICE_UNAVAILABLE, "Conecte o WhatsApp antes de disparar campanhas.");
        List<Cliente> publico = clientes.findByAceitaPromocoesTrueAndArquivadoFalse();
        if (publico.isEmpty()) throw new RegraException(HttpStatus.UNPROCESSABLE_ENTITY, "Nenhum cliente aceitou receber promoções ainda.");
        Campanha c = campanhas.save(new Campanha(titulo.trim(), texto.trim(), publico.size()));
        destinatarios.saveAll(publico.stream().map(cl -> new CampanhaDestinatario(c, cl)).toList());
        podeTerCampanhaAtiva.set(true);
        return c;
    }

    /** Agendador anti-ban: no máximo uma mensagem por ciclo, só no expediente, respeitando intervalo e teto do dia. */
    @Scheduled(fixedDelay = 5_000)
    @Transactional
    public void rodar() {
        if (!podeTerCampanhaAtiva.get()) return;
        if (!campanhas.existsByStatus(StatusCampanha.ENVIANDO)) {
            podeTerCampanhaAtiva.set(false);
            return;
        }
        Instant agora = Instant.now();
        if (!HorasUteis.dentroDoExpediente(agora, configuracoes.atual().getExpediente())) return;
        Campanha c = campanhas.proximaParaEnviar(agora, Limit.of(1)).orElse(null);
        if (c == null) return;
        if (destinatarios.countByEnviadaEmGreaterThanEqual(inicioDoDia()) >= limiteDia) return; // teto do dia: espera amanhã
        CampanhaDestinatario d = destinatarios.proximoPendente(c.getId(), Limit.of(1)).orElse(null);
        if (d == null) {
            c.concluir();
            campanhas.flush();
            if (!campanhas.existsByStatus(StatusCampanha.ENVIANDO)) podeTerCampanhaAtiva.set(false);
            return;
        }
        Cliente cl = d.getCliente();
        String numero = cl.isAceitaPromocoes() ? Whatsapp.normalizar(cl.getWhatsapp()) : null; // confere o consentimento na hora
        try {
            if (numero == null) {
                d.falhar("sem WhatsApp válido ou saiu da lista");
            } else {
                String mensagem = montar(c.getTexto(), cl.getNome());
                String waId = evolution.enviarTexto(numero, mensagem);
                if (waId == null || !mensagensWhatsapp.existsByWaId(waId)) {
                    mensagensWhatsapp.save(new MensagemWhatsapp(cl, false, mensagem, waId, true));
                }
                d.enviada();
                c.contarEnviado();
            }
        } catch (RuntimeException e) {
            log.warn("Campanha {} falhou no cliente {}: {}", c.getId(), cl.getId(), e.toString());
            d.falhar(e.getMessage());
        }
        c.agendarProximo(gap());
    }

    private static Instant inicioDoDia() {
        return LocalDate.now(HorasUteis.FUSO).atStartOfDay(HorasUteis.FUSO).toInstant();
    }

    private static Duration gap() {
        return Duration.ofSeconds(ThreadLocalRandom.current().nextInt(15, 36)); // 15 a 35 s
    }

    /** Pura (testável): troca {nome} pelo primeiro nome e acrescenta a instrução de saída (LGPD). */
    static String montar(String texto, String nomeCliente) {
        String primeiro = nomeCliente == null || nomeCliente.isBlank() ? "" : nomeCliente.trim().split("\\s+")[0];
        return texto.replace("{nome}", primeiro) + SAIDA;
    }
}
