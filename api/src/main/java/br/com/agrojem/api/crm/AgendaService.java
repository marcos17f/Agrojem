package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.UsuarioRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Agenda da equipe: visitas, entregas e instalações. Permissão de cliente conferida no serviço. */
@Service
public class AgendaService {
    private final CompromissoRepository compromissos;
    private final ClienteService clientes;
    private final OrcamentoRepository orcamentos;
    private final UsuarioRepository usuarios;
    private final Logado logado;

    AgendaService(CompromissoRepository compromissos, ClienteService clientes, OrcamentoRepository orcamentos,
                  UsuarioRepository usuarios, Logado logado) {
        this.compromissos = compromissos;
        this.clientes = clientes;
        this.orcamentos = orcamentos;
        this.usuarios = usuarios;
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

    /** Os compromissos ainda agendados, do mais próximo ao mais distante. */
    @Transactional(readOnly = true)
    public List<CompromissoDto> agenda() {
        return compromissos.porStatus(Compromisso.Status.AGENDADO).stream().map(CompromissoDto::de).toList();
    }

    @Transactional
    public CompromissoDto criar(long clienteId, Long orcamentoId, Long vendedorId, Compromisso.Tipo tipo, Instant quando, String observacao) {
        Usuario u = logado.usuario();
        Cliente cliente = clientes.visivel(clienteId, u);
        Orcamento orcamento = orcamentoId == null ? null
                : orcamentos.findById(orcamentoId).orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
        Usuario vendedor = vendedorId != null
                ? usuarios.findById(vendedorId).orElseThrow(() -> new NaoEncontradoException("Vendedor não encontrado."))
                : u; // por padrão, quem agenda fica responsável
        Compromisso c = compromissos.save(new Compromisso(cliente, orcamento, vendedor, tipo, quando, observacao == null || observacao.isBlank() ? null : observacao.trim()));
        return CompromissoDto.de(c);
    }

    @Transactional
    public CompromissoDto mudarStatus(long id, Compromisso.Status status) {
        Compromisso c = compromissos.findById(id).orElseThrow(() -> new NaoEncontradoException("Compromisso não encontrado."));
        c.mudar(status);
        return CompromissoDto.de(c);
    }
}
