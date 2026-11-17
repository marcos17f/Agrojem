package br.com.agrojem.api.crm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class NavControllerTest {

    @Test
    void retornaZerosParaPerfilFinanceiroSemConsultarCrm() {
        OrcamentoRepository orcamentos = mock(OrcamentoRepository.class);
        CompromissoRepository compromissos = mock(CompromissoRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        Logado logado = mock(Logado.class);

        Usuario u = new Usuario();
        ReflectionTestUtils.setField(u, "id", 10L);
        u.setPerfil(Perfil.FINANCEIRO);
        when(logado.usuario()).thenReturn(u);

        NavController controller = new NavController(orcamentos, compromissos, mensagens, logado);
        NavController.BadgesDto res = controller.badges();

        assertEquals(0L, res.funilAbertos());
        assertEquals(0L, res.agendaHoje());
        assertEquals(0L, res.conversasNaoLidas());
    }

    @Test
    void somaContadoresDeFunilAgendaEConversasParaAdmin() {
        OrcamentoRepository orcamentos = mock(OrcamentoRepository.class);
        CompromissoRepository compromissos = mock(CompromissoRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        Logado logado = mock(Logado.class);

        Usuario admin = new Usuario();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setPerfil(Perfil.ADMIN);
        admin.setFrentes(Set.of(Frente.DRONES));
        when(logado.usuario()).thenReturn(admin);

        Cliente cliente = new Cliente("Fazenda Teste", "5589999999999", "Bom Jesus", Origem.WHATSAPP);
        Orcamento aberto = new Orcamento(cliente, Frente.DRONES, Origem.WHATSAPP, null);
        when(orcamentos.quadro(any())).thenReturn(List.of(aberto));

        Compromisso hoje = new Compromisso(cliente, aberto, admin, Compromisso.Tipo.VISITA, Instant.now(), "visita");
        when(compromissos.porStatus(Compromisso.Status.AGENDADO)).thenReturn(List.of(hoje));

        MensagemWhatsappRepository.ConversaView cv = mock(MensagemWhatsappRepository.ConversaView.class);
        when(cv.getNaoLidas()).thenReturn(4L);
        when(mensagens.conversas(0L)).thenReturn(List.of(cv));

        NavController controller = new NavController(orcamentos, compromissos, mensagens, logado);
        NavController.BadgesDto res = controller.badges();

        assertEquals(1L, res.funilAbertos());
        assertEquals(1L, res.agendaHoje());
        assertEquals(4L, res.conversasNaoLidas());
    }
}
