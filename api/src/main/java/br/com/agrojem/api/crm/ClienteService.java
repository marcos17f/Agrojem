package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.ClienteDtos.ClienteDto;
import br.com.agrojem.api.crm.ClienteDtos.ExportacaoDto;
import br.com.agrojem.api.crm.ClienteDtos.ClienteForm;
import br.com.agrojem.api.crm.ClienteDtos.ClienteResumo;
import br.com.agrojem.api.crm.ClienteDtos.TransferenciaDto;
import br.com.agrojem.api.crm.ClienteDtos.VendedorDto;
import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import br.com.agrojem.api.usuario.UsuarioRepository;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cadastro de clientes e carteira. Visibilidade: o administrador vê todos; o vendedor vê os da sua carteira e os sem dono
 * (conferido aqui, não só na tela). Cliente nunca é apagado: é arquivado.
 */
@Service
@Transactional
public class ClienteService {
    static final String SEM_PERMISSAO = "Este cliente é da carteira de outro vendedor.";

    private final ClienteRepository clientes;
    private final CarteiraTransferenciaRepository transferencias;
    private final UsuarioRepository usuarios;
    private final OrcamentoRepository orcamentos;
    private final MensagemWhatsappRepository mensagens;
    private final CompromissoRepository compromissos;
    private final RetencaoCrm retencao;
    private final Logado logado;

    ClienteService(ClienteRepository clientes, CarteiraTransferenciaRepository transferencias, UsuarioRepository usuarios,
                   OrcamentoRepository orcamentos, MensagemWhatsappRepository mensagens, CompromissoRepository compromissos,
                   RetencaoCrm retencao, Logado logado) {
        this.clientes = clientes;
        this.transferencias = transferencias;
        this.orcamentos = orcamentos;
        this.usuarios = usuarios;
        this.mensagens = mensagens;
        this.compromissos = compromissos;
        this.retencao = retencao;
        this.logado = logado;
    }

    @Transactional(readOnly = true)
    public List<ClienteResumo> listar(String busca, Long vendedorId, boolean arquivados) {
        Usuario u = logado.usuario();
        String termo = busca == null || busca.isBlank() ? "" : "%" + busca.trim().toLowerCase(Locale.ROOT) + "%";
        String numero = busca == null ? "" : busca.replaceAll("[\\s()+-]", ""); // "(86) 98164" procura pelos dígitos
        if (numero.matches("\\d{4,}")) termo = "%" + numero + "%";
        long visivelPara = Logado.admin(u) ? 0 : u.getId();
        return clientes.buscar(arquivados, visivelPara, vendedorId == null ? 0 : vendedorId, termo, Limit.of(300))
                .stream().map(ClienteResumo::de).toList();
    }

    @Transactional(readOnly = true)
    public ClienteDto ficha(long id) {
        Usuario u = logado.usuario();
        Cliente c = visivel(id, u);
        List<Orcamento> orcs = orcamentos.doCliente(id).stream().filter(o -> OrcamentoService.podeVer(u, o)).toList();
        return ClienteDto.de(c, transferencias.findByClienteIdOrderByIdDesc(id).stream().map(TransferenciaDto::de).toList(), orcs);
    }

    public ClienteDto criar(ClienteForm f) {
        Usuario u = logado.usuario();
        String whatsapp = whatsappUnico(f.whatsapp(), null, u);
        Cliente c = new Cliente(f.nome().trim(), whatsapp, f.cidade().trim(), f.origem());
        preencher(c, f);
        // vendedor que cadastra fica com o cliente; o administrador escolhe (ou deixa sem dono)
        c.setVendedor(Logado.admin(u) ? (f.vendedorId() == null ? null : vendedor(f.vendedorId())) : u);
        clientes.save(c);
        if (c.getVendedor() != null) transferencias.save(new CarteiraTransferencia(c, null, c.getVendedor(), u));
        clientes.flush();
        return ficha(c.getId());
    }

    public ClienteDto editar(long id, ClienteForm f) {
        Usuario u = logado.usuario();
        Cliente c = visivel(id, u);
        RegraException.conferirVersao(f.versao(), c.getVersao());
        c.setWhatsapp(whatsappUnico(f.whatsapp(), c.getId(), u));
        c.setNome(f.nome().trim());
        c.setCidade(f.cidade().trim());
        c.setOrigem(f.origem());
        preencher(c, f);
        clientes.flush(); // a versão só sobe no flush: a ficha devolvida leva a versão nova
        return ficha(id);
    }

    /** Só o administrador troca a carteira; cada troca fica registrada. */
    public ClienteDto transferir(long id, Long vendedorId) {
        Usuario u = logado.usuario();
        if (!Logado.admin(u)) throw new RegraException(HttpStatus.FORBIDDEN, "Só o administrador transfere a carteira.");
        Cliente c = buscar(id);
        Usuario para = vendedorId == null ? null : vendedor(vendedorId);
        Usuario de = c.getVendedor();
        if (!Objects.equals(de == null ? null : de.getId(), para == null ? null : para.getId())) {
            c.setVendedor(para);
            transferencias.save(new CarteiraTransferencia(c, de, para, u));
        }
        clientes.flush();
        return ficha(id);
    }

    public ClienteDto arquivar(long id, boolean arquivado) {
        if (!Logado.admin(logado.usuario())) throw new RegraException(HttpStatus.FORBIDDEN, "Só o administrador arquiva clientes.");
        buscar(id).setArquivado(arquivado);
        clientes.flush();
        return ficha(id);
    }

    /** LGPD (pedido do titular): tudo o que o sistema guarda sobre o cliente. Só administrador ou gerente. */
    @Transactional(readOnly = true)
    public ExportacaoDto exportar(long id) {
        if (!Logado.admin(logado.usuario())) throw new RegraException(HttpStatus.FORBIDDEN, "Só o administrador exporta dados de clientes.");
        return new ExportacaoDto(ficha(id),
                mensagens.findByClienteIdOrderByCriadaEm(id).stream().map(ConversaService.MensagemDto::de).toList(),
                compromissos.doCliente(id).stream().map(AgendaService.CompromissoDto::de).toList(),
                Instant.now());
    }

    /** LGPD (pedido do titular): mesma anonimização da retenção automática. Não tem volta. Só administrador ou gerente. */
    public ClienteDto anonimizar(long id) {
        if (!Logado.admin(logado.usuario())) throw new RegraException(HttpStatus.FORBIDDEN, "Só o administrador anonimiza clientes.");
        retencao.anonimizar(List.of(buscar(id)));
        clientes.flush();
        return ficha(id);
    }

    @Transactional(readOnly = true)
    public List<VendedorDto> vendedores() {
        return usuarios.findAllByOrderByNomeAsc().stream()
                .filter(x -> x.isAtivo() && x.getPerfil() != Perfil.EDITOR && x.getPerfil() != Perfil.FINANCEIRO)
                .map(VendedorDto::de).toList();
    }

    /**
     * Cliente do pedido público: acha pelo WhatsApp (nunca duplica) ou cria sem dono.
     * LGPD: dados e consentimento de um cliente já cadastrado não são sobrescritos pela rota pública (qualquer pessoa
     * pode digitar o número de terceiro); o aceite pelo site só vale na criação do cadastro novo.
     */
    Cliente doPedidoDoSite(String nome, String whatsapp, String cidade, String uf, boolean aceitaPromocoes) {
        travarWhatsapp(whatsapp);
        return clientes.findByWhatsapp(whatsapp).orElseGet(() -> {
            Cliente novo = new Cliente(nome, whatsapp, cidade, Origem.SITE);
            novo.setUf(uf);
            if (aceitaPromocoes) novo.consentimento(true, "site");
            return clientes.save(novo);
        });
    }

    /** Serializa operações concorrentes sobre o mesmo WhatsApp (webhook / pedido do site) até o commit. */
    void travarWhatsapp(String whatsapp) {
        clientes.travarPorWhatsapp(whatsapp);
    }

    /** Só busca (não cria): usado para mensagens que a loja mandou pelo celular. */
    Optional<Cliente> porWhatsapp(String whatsapp) {
        return clientes.findByWhatsapp(whatsapp);
    }

    /** Contato que chegou pelo WhatsApp: acha pelo número ou cria sem dono, com o nome do perfil (ou o próprio número). */
    Cliente deWhatsapp(String whatsapp, String nome) {
        return clientes.findByWhatsapp(whatsapp).orElseGet(() -> {
            String n = nome == null || nome.isBlank() ? "Contato " + whatsapp : ConversaService.truncar(nome.trim(), 120);
            return clientes.save(new Cliente(n, whatsapp, "", Origem.WHATSAPP));
        });
    }

    /** Ver e editar: administrador, dono da carteira ou cliente sem dono. */
    static boolean podeVer(Usuario u, Cliente c) {
        return Logado.admin(u) || c.getVendedor() == null || c.getVendedor().getId().equals(u.getId());
    }

    Cliente visivel(long id, Usuario u) {
        Cliente c = buscar(id);
        if (!podeVer(u, c)) throw new RegraException(HttpStatus.FORBIDDEN, SEM_PERMISSAO);
        return c;
    }

    Cliente buscar(long id) {
        return clientes.findById(id).orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));
    }

    /** Usuário que pode ter carteira ou orçamento: ativo e vendedor, gerente ou administrador. */
    Usuario vendedor(long id) {
        return usuarios.findById(id).filter(x -> x.isAtivo() && x.getPerfil() != Perfil.EDITOR && x.getPerfil() != Perfil.FINANCEIRO)
                .orElseThrow(() -> new CampoInvalidoException("vendedorId", "escolha um vendedor ativo"));
    }

    private String whatsappUnico(String digitado, Long ignorar, Usuario u) {
        String w = Whatsapp.normalizar(digitado);
        if (w == null) throw new CampoInvalidoException("whatsapp", "WhatsApp inválido: informe DDD + número");
        clientes.findByWhatsapp(w).filter(x -> !x.getId().equals(ignorar)).ifPresent(x -> {
            String msg = podeVer(u, x)
                    ? "Já existe o cliente %s (nº %d) com este WhatsApp.".formatted(x.getNome(), x.getId())
                    : "Já existe um cliente cadastrado com este WhatsApp.";
            throw new RegraException(HttpStatus.CONFLICT, msg);
        });
        return w;
    }

    private static void preencher(Cliente c, ClienteForm f) {
        c.setUf(f.uf() == null || f.uf().isBlank() ? null : f.uf());
        c.setFazendas(f.fazendas() == null || f.fazendas().isBlank() ? null : f.fazendas().trim());
        c.setCulturas(f.culturas() == null ? List.of() : f.culturas().stream().distinct().toList());
        c.setAreaHa(f.areaHa());
        c.consentimento(f.aceitaPromocoes(), "painel");
    }
}
