package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import java.time.Instant;
import java.time.LocalDate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Navegação lateral: endpoint único para todos os contadores (badges).
 */
@RestController
@RequestMapping("/v1/admin/nav")
public class NavController {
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
}
