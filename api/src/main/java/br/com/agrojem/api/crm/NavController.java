package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Navegação lateral: endpoint único para todos os contadores (badges) e registro de telemetria (nav_click).
 */
@RestController
@RequestMapping("/v1/admin/nav")
public class NavController {
    private static final Logger log = LoggerFactory.getLogger(NavController.class);

    private final OrcamentoRepository orcamentos;
    private final CompromissoRepository compromissos;
    private final MensagemWhatsappRepository mensagens;
    private final Logado logado;

    NavController(OrcamentoRepository orcamentos, CompromissoRepository compromissos,
                  MensagemWhatsappRepository mensagens, Logado logado) {
        this.orcamentos = orcamentos;
        this.compromissos = compromissos;
        this.mensagens = mensagens;
        this.logado = logado;
    }

    public record BadgesDto(long funilAbertos, long agendaHoje, long conversasNaoLidas) {}

    public record NavClickForm(
            @NotBlank @Size(max = 60) String itemId,
            @NotBlank @Size(max = 30) String userRole,
            @NotBlank @Size(max = 40) String timestamp) {}

    @GetMapping("/badges")
    @Transactional(readOnly = true)
    public BadgesDto badges() {
        Usuario u = logado.usuario();
        Perfil p = u.getPerfil();
        if (p == Perfil.FINANCEIRO || p == Perfil.EDITOR) {
            return new BadgesDto(0, 0, 0);
        }
        LocalDate hoje = LocalDate.now(HorasUteis.FUSO);
        Instant inicioHoje = hoje.atStartOfDay(HorasUteis.FUSO).toInstant();
        Instant fimHoje = hoje.plusDays(1).atStartOfDay(HorasUteis.FUSO).toInstant();

        boolean gestor = Logado.admin(u);
        long funilAbertos = gestor
                ? orcamentos.contarAbertosAdmin()
                : u.getFrentes().isEmpty()
                        ? orcamentos.contarAbertosProprios(u.getId())
                        : orcamentos.contarAbertosVendedor(u.getId(), u.getFrentes());

        long agendaHoje = gestor
                ? compromissos.contarAgendadosAdmin(inicioHoje, fimHoje)
                : compromissos.contarAgendadosVendedor(u.getId(), inicioHoje, fimHoje);

        long conversasNaoLidas = mensagens.contarNaoLidas(gestor ? 0 : u.getId());

        return new BadgesDto(funilAbertos, agendaHoje, conversasNaoLidas);
    }

    @PostMapping("/telemetria")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registrarClique(@Valid @RequestBody NavClickForm form) {
        // perfil vem da sessão autenticada e campos são sanitizados contra log injection (CRLF)
        Perfil perfil = logado.usuario().getPerfil();
        log.info("nav_click itemId={} userRole={} timestamp={}", limparLog(form.itemId()), perfil, limparLog(form.timestamp()));
    }

    private static String limparLog(String s) {
        return s.replaceAll("[\\r\\n\\t]", "_");
    }
}
