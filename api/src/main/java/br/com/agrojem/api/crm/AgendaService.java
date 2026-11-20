package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.usuario.Usuario;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Agenda da equipe: visitas, entregas e instalações. Permissão de cliente e vendedor conferida no serviço. */
@Service
public class AgendaService {
    private final CompromissoRepository compromissos;
    private final ClienteService clientes;
    private final OrcamentoRepository orcamentos;
    private final Logado logado;

    AgendaService(CompromissoRepository compromissos, ClienteService clientes, OrcamentoRepository orcamentos, Logado logado) {
        this.compromissos = compromissos;
        this.clientes = clientes;
        this.orcamentos = orcamentos;
        this.logado = logado;
    }

    public record CompromissoDto(Long id, Long clienteId, String clienteNome, String whatsapp, Long orcamentoId,
                                 String vendedorNome, Compromisso.Tipo tipo, Instant quando, String observacao, Compromisso.Status status) {
        static CompromissoDto de(Compromisso c) {
            return new CompromissoDto(c.getId(), c.getCliente().getId(), c.getCliente().getNome(), c.getCliente().getWhatsapp(),
                    c.getOrcamento() == null ? null : c.getOrcamento().getId(),
                    c.getVendedor() == null ? null : c.getVendedor().getNome(),
                    c.getTipo(), c.getQuando(), c.getObservacao(), c.getStatus());
        }
    }

    /** Os compromissos agendados visíveis ao usuário logado (admin/gerente: todos; vendedor: só os dele/sem dono da carteira). */
    @Transactional(readOnly = true)
    public List<CompromissoDto> agenda() {
        Usuario u = logado.usuario();
        return compromissos.porStatus(Compromisso.Status.AGENDADO).stream()
                .filter(c -> podeVer(u, c))
                .map(CompromissoDto::de).toList();
    }

    @Transactional
    public CompromissoDto criar(long clienteId, Long orcamentoId, Long vendedorId, Compromisso.Tipo tipo, Instant quando, String observacao) {
        Usuario u = logado.usuario();
        Cliente cliente = clientes.visivel(clienteId, u);
        Orcamento orcamento = null;
        if (orcamentoId != null) {
            orcamento = orcamentos.comCliente(orcamentoId)
                    .orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
            if (!orcamento.getCliente().getId().equals(cliente.getId())) {
                throw new CampoInvalidoException("orcamentoId", "este orçamento pertence a outro cliente");
            }
            if (!OrcamentoService.podeVer(u, orcamento)) {
                throw new RegraException(HttpStatus.FORBIDDEN, OrcamentoService.NAO_E_SEU);
            }
        }
        Usuario vendedor;
        if (vendedorId == null || vendedorId.equals(u.getId())) {
            vendedor = u;
        } else if (Logado.admin(u)) {
            vendedor = clientes.vendedor(vendedorId);
        } else {
            throw new RegraException(HttpStatus.FORBIDDEN, "Só administrador ou gerente agenda em nome de outro vendedor.");
        }
        Compromisso c = compromissos.save(new Compromisso(cliente, orcamento, vendedor, tipo, quando, observacao == null || observacao.isBlank() ? null : observacao.trim()));
        return CompromissoDto.de(c);
    }

    @Transactional
    public CompromissoDto mudarStatus(long id, Compromisso.Status status) {
        Usuario u = logado.usuario();
        Compromisso c = compromissos.findById(id).orElseThrow(() -> new NaoEncontradoException("Compromisso não encontrado."));
        if (!podeVer(u, c)) {
            throw new RegraException(HttpStatus.FORBIDDEN, "Este compromisso pertence a outro vendedor.");
        }
        c.mudar(status);
        return CompromissoDto.de(c);
    }

    static boolean podeVer(Usuario u, Compromisso c) {
        if (Logado.admin(u)) return true;
        if (c.getVendedor() != null) return c.getVendedor().getId().equals(u.getId());
        return ClienteService.podeVer(u, c.getCliente());
    }
}
