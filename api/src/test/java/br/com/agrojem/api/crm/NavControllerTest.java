package br.com.agrojem.api.crm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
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
        verifyNoInteractions(orcamentos, compromissos, mensagens);
    }

    @Test
    void somaContadoresDeFunilAgendaEConversasParaAdminViaCount() {
        OrcamentoRepository orcamentos = mock(OrcamentoRepository.class);
        CompromissoRepository compromissos = mock(CompromissoRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        Logado logado = mock(Logado.class);

        Usuario admin = new Usuario();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setPerfil(Perfil.ADMIN);
        admin.setFrentes(Set.of(Frente.DRONES));
        when(logado.usuario()).thenReturn(admin);

        when(orcamentos.contarAbertosAdmin()).thenReturn(5L);
        when(compromissos.contarAgendadosAdmin(any(), any())).thenReturn(2L);
        when(mensagens.contarNaoLidas(0L)).thenReturn(4L);

        NavController controller = new NavController(orcamentos, compromissos, mensagens, logado);
        NavController.BadgesDto res = controller.badges();

        assertEquals(5L, res.funilAbertos());
        assertEquals(2L, res.agendaHoje());
        assertEquals(4L, res.conversasNaoLidas());
    }

    @Test
    void vendedorConsultaApenasContadoresVisiveisParaSuaCarteiraEFrentes() {
        OrcamentoRepository orcamentos = mock(OrcamentoRepository.class);
        CompromissoRepository compromissos = mock(CompromissoRepository.class);
        MensagemWhatsappRepository mensagens = mock(MensagemWhatsappRepository.class);
        Logado logado = mock(Logado.class);

        Usuario ana = new Usuario();
        ReflectionTestUtils.setField(ana, "id", 2L);
        ana.setPerfil(Perfil.VENDEDOR);
        ana.setFrentes(Set.of(Frente.DRONES));
        when(logado.usuario()).thenReturn(ana);

        when(orcamentos.contarAbertosVendedor(eq(2L), eq(Set.of(Frente.DRONES)))).thenReturn(3L);
        when(compromissos.contarAgendadosVendedor(eq(2L), any(), any())).thenReturn(1L);
        when(mensagens.contarNaoLidas(2L)).thenReturn(7L);

        NavController controller = new NavController(orcamentos, compromissos, mensagens, logado);
        NavController.BadgesDto res = controller.badges();

        assertEquals(3L, res.funilAbertos());
        assertEquals(1L, res.agendaHoje());
        assertEquals(7L, res.conversasNaoLidas());
        verify(compromissos).contarAgendadosVendedor(eq(2L), any(), any());
    }
}
