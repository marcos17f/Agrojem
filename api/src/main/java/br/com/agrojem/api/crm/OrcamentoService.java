package br.com.agrojem.api.crm;

import static br.com.agrojem.api.crm.StatusOrcamento.EM_ATENDIMENTO;
import static br.com.agrojem.api.crm.StatusOrcamento.GANHO;
import static br.com.agrojem.api.crm.StatusOrcamento.NEGOCIACAO;
import static br.com.agrojem.api.crm.StatusOrcamento.NOVO;
import static br.com.agrojem.api.crm.StatusOrcamento.PERDIDO;
import static br.com.agrojem.api.crm.StatusOrcamento.PROPOSTA_ENVIADA;

import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.ClienteDtos.PessoaDto;
import br.com.agrojem.api.crm.OrcamentoDtos.Alerta;
import br.com.agrojem.api.crm.OrcamentoDtos.Card;
import br.com.agrojem.api.crm.OrcamentoDtos.ClienteCard;
import br.com.agrojem.api.crm.OrcamentoDtos.Detalhe;
import br.com.agrojem.api.crm.OrcamentoDtos.EditarForm;
import br.com.agrojem.api.crm.OrcamentoDtos.EventoDto;
import br.com.agrojem.api.crm.OrcamentoDtos.GanhoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.ItemDto;
import br.com.agrojem.api.crm.OrcamentoDtos.ItemForm;
import br.com.agrojem.api.crm.OrcamentoDtos.NovoOrcamentoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.Numeros;
import br.com.agrojem.api.crm.OrcamentoDtos.PerdidoForm;
import br.com.agrojem.api.crm.OrcamentoDtos.PropostaForm;
import br.com.agrojem.api.crm.OrcamentoDtos.Quadro;
import br.com.agrojem.api.crm.OrcamentoEvento.Tipo;
import br.com.agrojem.api.produto.Produto;
import br.com.agrojem.api.produto.ProdutoRepository;
import br.com.agrojem.api.usuario.Usuario;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

/**
 * Funil de orçamentos. Cada botão da tela é um método aqui (nunca um "PUT status" genérico). Em todos:
 * 1) permissão no servidor, 2) regra de transição no {@link Funil}, 3) versão (edição simultânea), 4) histórico.
 * Vendedor: vê e assume a fila aberta das suas frentes, opera só os seus. Administrador: tudo.
 */
@Service
@Transactional
public class OrcamentoService {
    static final String NAO_E_SEU = "Este orçamento é de outro vendedor.";

    private final OrcamentoRepository orcamentos;
    private final OrcamentoEventoRepository eventos;
    private final ClienteService clientes;
    private final CarteiraTransferenciaRepository transferencias;
    private final ConfiguracaoCrmRepository configuracoes;
    private final ProdutoRepository produtos;
    private final Logado logado;
    private final EvolutionService evolution;
    private final MensagemWhatsappRepository mensagensWhatsapp;
    private final TransactionOperations tx;

    private record DadosEnvio(long clienteId, String numero, String texto) {}

    OrcamentoService(OrcamentoRepository orcamentos, OrcamentoEventoRepository eventos, ClienteService clientes,
                     CarteiraTransferenciaRepository transferencias, ConfiguracaoCrmRepository configuracoes,
                     ProdutoRepository produtos, Logado logado, EvolutionService evolution,
                     MensagemWhatsappRepository mensagensWhatsapp, TransactionOperations tx) {
        this.orcamentos = orcamentos;
        this.eventos = eventos;
        this.clientes = clientes;
        this.transferencias = transferencias;
        this.configuracoes = configuracoes;
        this.produtos = produtos;
        this.logado = logado;
        this.evolution = evolution;
        this.mensagensWhatsapp = mensagensWhatsapp;
        this.tx = tx;
    }

    /** Envia fora de transação e registra no chat de forma idempotente (ON CONFLICT wa_id). */
    private Detalhe enviarERegistrar(long orcamentoId, DadosEnvio envio) {
        String waId = evolution.enviarTexto(envio.numero(), envio.texto());
        return tx.execute(s -> {
            mensagensWhatsapp.registrarSeNovo(envio.clienteId(), false, envio.texto(),
                    ConversaService.truncar(waId, 128), true, Instant.now());
            Usuario u = logado.usuario();
            return resposta(visivel(orcamentoId, u), u);
        });
    }

    // ---------- leitura ----------

    @Transactional(readOnly = true)
    public Quadro quadro(Frente frente, Long vendedorId, Origem origem, boolean meuFoco) {
        Usuario u = logado.usuario();
        ConfiguracaoCrm cfg = configuracoes.atual();
        Instant agora = Instant.now();
        LocalDate hoje = LocalDate.now(HorasUteis.FUSO);
        Instant inicioMes = hoje.withDayOfMonth(1).atStartOfDay(HorasUteis.FUSO).toInstant();

        List<Orcamento> visiveis = orcamentos.quadro(inicioMes).stream()
                .filter(o -> podeVer(u, o))
                .filter(o -> frente == null || o.getFrente() == frente)
                .filter(o -> origem == null || o.getOrigem() == origem)
                .filter(o -> vendedorId == null || (vendedorId == 0 ? o.getVendedor() == null : o.getVendedor() != null && o.getVendedor().getId().equals(vendedorId)))
                .filter(o -> !meuFoco || ehDele(u, o))
                .toList();

        Instant inicioHoje = hoje.atStartOfDay(HorasUteis.FUSO).toInstant();
        List<Orcamento> ganhos = visiveis.stream().filter(o -> o.getStatus() == GANHO).toList();
        long perdidos = visiveis.stream().filter(o -> o.getStatus() == PERDIDO).count();
        Numeros numeros = new Numeros(
                visiveis.stream().filter(o -> !o.getCriadoEm().isBefore(inicioHoje)).count(),
                visiveis.stream().filter(o -> o.getStatus().aberto()).count(),
                soma(visiveis.stream().filter(o -> o.getStatus() == PROPOSTA_ENVIADA || o.getStatus() == NEGOCIACAO).map(Orcamento::getValorProposta).toList()),
                ganhos.size(),
                soma(ganhos.stream().map(Orcamento::getValorFinal).toList()),
                ganhos.isEmpty() && perdidos == 0 ? null : (int) Math.round(100.0 * ganhos.size() / (ganhos.size() + perdidos)));
        return new Quadro(numeros, visiveis.stream().map(o -> card(o, u, cfg, agora, hoje)).toList(), cfg.getValidadePropostaDias());
    }

    @Transactional(readOnly = true)
    public Detalhe detalhe(long id) {
        Usuario u = logado.usuario();
        return resposta(visivel(id, u), u);
    }

    /**
     * Resposta das ações: quem acabou de agir sempre recebe o resultado (o vendedor que lança um orçamento de outra
     * frente não o vê depois, mas a criação não pode falhar por isso).
     */
    private Detalhe resposta(Orcamento o, Usuario u) {
        orcamentos.flush(); // a versão só sobe no flush, e o painel manda essa versão na próxima ação
        return new Detalhe(card(o, u, configuracoes.atual(), Instant.now(), LocalDate.now(HorasUteis.FUSO)),
                o.getObservacao(), o.getPrimeiraRespostaEm(), o.getPropostaEm(), o.getFechadoEm(), o.getMotivoPerdaTexto(),
                eventos.historico(o.getId()).stream().map(EventoDto::de).toList());
    }

    // ---------- criação ----------

    /** "+ Novo orçamento" do painel (telefone, balcão, WhatsApp direto, visita, indicação). */
    public Detalhe criar(NovoOrcamentoForm f) {
        Usuario u = logado.usuario();
        if (f.origem() == Origem.SITE) throw new CampoInvalidoException("origem", "pedido do site entra sozinho pelo site");
        Cliente cliente = clientes.visivel(f.clienteId(), u);
        Orcamento o = new Orcamento(cliente, f.frente(), f.origem(), null);
        o.itens(itens(f.itens()));
        o.observacao(texto(f.observacao()));
        Usuario responsavel;
        if (Logado.admin(u)) {
            responsavel = f.vendedorId() != null ? vendedorDaFrente(f.vendedorId(), f.frente()) : daCarteira(cliente, f.frente());
        } else {
            // vendedor que lança fica com o orçamento se atende a frente; senão vai para a fila de quem atende
            responsavel = u.atende(f.frente()) ? u : daCarteira(cliente, f.frente());
        }
        abrir(o, responsavel, u);
        if (responsavel == u) o.primeiraResposta();
        return resposta(o, u);
    }

    /** Usado também pelo pedido do site: grava, atribui (carteira ou fila) e registra no histórico. */
    void abrir(Orcamento o, Usuario responsavel, Usuario quem) {
        if (responsavel != null) {
            o.responsavel(responsavel);
            o.mudarStatus(EM_ATENDIMENTO);
        }
        orcamentos.save(o);
        registrar(o, quem, Tipo.CRIADO, null, o.getStatus().name(), null,
                responsavel == null ? "fila da frente" : "atribuído a " + responsavel.getNome());
    }

    /**
     * Mensagem de WhatsApp pedindo orçamento: abre o card em "Novo" (ou direto com o dono da carteira). Um por cliente
     * enquanto houver card em andamento, para a conversa seguinte não gerar duplicata. A mensagem vai na observação.
     */
    void abrirDoWhatsapp(Cliente cliente, Frente frente, String texto) {
        if (orcamentos.existsByClienteIdAndArquivadoFalseAndStatusNotIn(cliente.getId(), List.of(GANHO, PERDIDO))) return;
        Orcamento o = new Orcamento(cliente, frente, Origem.WHATSAPP, null);
        o.observacao(texto.length() > 500 ? texto.substring(0, 500) : texto); // a coluna aceita 1000; folga para o futuro
        abrir(o, daCarteira(cliente, frente), null);
    }

    /** Dono da carteira, se ele atende a frente; senão null (fila aberta da frente). */
    Usuario daCarteira(Cliente c, Frente frente) {
        Usuario v = c.getVendedor();
        return v != null && v.isAtivo() && v.atende(frente) ? v : null;
    }

    // ---------- ações (botões do card) ----------

    public Detalhe assumir(long id, Long versao) {
        Usuario u = logado.usuario();
        Orcamento o = orcamentos.comCliente(id).orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
        if (!Logado.admin(u) && !u.atende(o.getFrente())) throw new RegraException(HttpStatus.FORBIDDEN, "Você não atende a frente deste orçamento.");
        if (o.isArquivado()) throw new RegraException(HttpStatus.CONFLICT, "Orçamento arquivado.");
        RegraException.conferirVersao(versao, o.getVersao());
        Funil.exigir(o.getStatus(), EM_ATENDIMENTO);
        o.responsavel(u);
        o.primeiraResposta();
        mudar(o, u, EM_ATENDIMENTO, null);
        // quem atende primeiro um cliente sem dono fica com ele na carteira
        Cliente c = o.getCliente();
        if (c.getVendedor() == null) {
            c.setVendedor(u);
            transferencias.save(new CarteiraTransferencia(c, null, u, u));
        }
        return resposta(o, u);
    }

    /** Administrador atribui ou redistribui (inclusive tirando da fila). */
    public Detalhe atribuir(long id, long vendedorId, Long versao) {
        Usuario u = soAdmin("Só o administrador redistribui orçamentos.");
        Orcamento o = buscar(id, versao);
        if (!o.getStatus().aberto()) throw new RegraException(HttpStatus.CONFLICT, "Orçamento fechado: reabra antes de trocar o responsável.");
        Usuario novo = vendedorDaFrente(vendedorId, o.getFrente());
        String de = o.getVendedor() == null ? "fila" : o.getVendedor().getNome();
        o.responsavel(novo);
        registrar(o, u, Tipo.RESPONSAVEL, de, novo.getNome(), null, null);
        if (o.getStatus() == NOVO) mudar(o, u, EM_ATENDIMENTO, null);
        return resposta(o, u);
    }

    public Detalhe proposta(long id, PropostaForm f) {
        Usuario u = logado.usuario();
        Orcamento o = operavel(id, f.versao(), u);
        Funil.exigir(o.getStatus(), PROPOSTA_ENVIADA);
        LocalDate validade = validade(f.validade());
        o.proposta(f.valor(), validade);
        o.primeiraResposta();
        mudar(o, u, PROPOSTA_ENVIADA, null);
        registrar(o, u, Tipo.VALOR, null, "proposta até " + validade, f.valor(), null);
        return resposta(o, u);
    }

    /** Envia a proposta pelo WhatsApp do cliente via Evolution (humanizado). Fora da transação para não prender o pool. */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public Detalhe enviarWhatsapp(long id, Long versao) {
        DadosEnvio envio = tx.execute(s -> {
            Usuario u = logado.usuario();
            Orcamento o = operavel(id, versao, u);
            if (o.getValorProposta() == null) throw new RegraException(HttpStatus.CONFLICT, "Registre a proposta antes de enviar pelo WhatsApp.");
            String numero = Whatsapp.normalizar(o.getCliente().getWhatsapp());
            if (numero == null) throw new RegraException(HttpStatus.UNPROCESSABLE_ENTITY, "Cliente sem WhatsApp válido.");
            String texto = MensagemOrcamento.proposta(o.getCliente().getNome(), o.getItens(),
                    o.getValorProposta(), o.getValidadeProposta(), java.time.LocalTime.now(HorasUteis.FUSO));
            return new DadosEnvio(o.getCliente().getId(), numero, texto);
        });
        return enviarERegistrar(id, envio);
    }

    /** Dados de um follow-up de proposta parada, com a mensagem já pronta. */
    public record LembreteDto(long orcamentoId, long versao, String clienteNome, String whatsapp, Frente frente,
                              java.time.LocalDate validade, java.math.BigDecimal valorProposta, long diasParado,
                              StatusOrcamento status, String mensagemSugerida) {
        static LembreteDto de(Orcamento o) {
            long dias = o.getPropostaEm() == null ? 0 : java.time.Duration.between(o.getPropostaEm(), Instant.now()).toDays();
            return new LembreteDto(o.getId(), o.getVersao(), o.getCliente().getNome(), o.getCliente().getWhatsapp(),
                    o.getFrente(), o.getValidadeProposta(), o.getValorProposta(), dias, o.getStatus(),
                    MensagemOrcamento.lembrete(o.getCliente().getNome(), o.getValidadeProposta(), java.time.LocalTime.now(HorasUteis.FUSO)));
        }
    }

    /** Propostas em aberto que o usuário pode cutucar (admin: todas; vendedor: as dele). */
    @Transactional(readOnly = true)
    public List<LembreteDto> lembretes() {
        Usuario u = logado.usuario();
        return orcamentos.paraLembrar().stream().filter(o -> podeOperar(u, o)).map(LembreteDto::de).toList();
    }

    /** Envia o follow-up curto da proposta pelo WhatsApp fora da transação (diferente do envio da proposta cheia). */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public Detalhe enviarLembrete(long id, Long versao) {
        DadosEnvio envio = tx.execute(s -> {
            Usuario u = logado.usuario();
            Orcamento o = operavel(id, versao, u);
            if (o.getValorProposta() == null) throw new RegraException(HttpStatus.CONFLICT, "Este orçamento não tem proposta para lembrar.");
            String numero = Whatsapp.normalizar(o.getCliente().getWhatsapp());
            if (numero == null) throw new RegraException(HttpStatus.UNPROCESSABLE_ENTITY, "Cliente sem WhatsApp válido.");
            String texto = MensagemOrcamento.lembrete(o.getCliente().getNome(), o.getValidadeProposta(), java.time.LocalTime.now(HorasUteis.FUSO));
            return new DadosEnvio(o.getCliente().getId(), numero, texto);
        });
        return enviarERegistrar(id, envio);
    }

    /** Ajuste de valor e validade com a proposta na mesa: o valor anterior continua no histórico. */
    public Detalhe ajustarValor(long id, PropostaForm f) {
        Usuario u = logado.usuario();
        Orcamento o = operavel(id, f.versao(), u);
        Funil.exigirPropostaAberta(o.getStatus());
        LocalDate validade = validade(f.validade() == null ? o.getValidadeProposta() : f.validade());
        o.proposta(f.valor(), validade);
        registrar(o, u, Tipo.VALOR, null, "proposta até " + validade, f.valor(), null);
        return resposta(o, u);
    }

    public Detalhe negociacao(long id, Long versao) {
        Usuario u = logado.usuario();
        Orcamento o = operavel(id, versao, u);
        Funil.exigir(o.getStatus(), NEGOCIACAO);
        mudar(o, u, NEGOCIACAO, null);
        return resposta(o, u);
    }

    public Detalhe ganho(long id, GanhoForm f) {
        Usuario u = logado.usuario();
        Orcamento o = operavel(id, f.versao(), u);
        Funil.exigir(o.getStatus(), GANHO);
        o.ganho(f.valorFinal(), f.formaPagamento(), f.entregaPrevista());
        mudar(o, u, GANHO, null);
        registrar(o, u, Tipo.VALOR, null, "venda " + f.formaPagamento(), f.valorFinal(), null);
        return resposta(o, u);
    }

    public Detalhe perdido(long id, PerdidoForm f) {
        Usuario u = logado.usuario();
        // card na fila (sem dono) só o administrador fecha; o vendedor assume antes
        Orcamento o = operavel(id, f.versao(), u);
        Funil.exigir(o.getStatus(), PERDIDO);
        String texto = texto(f.texto());
        if (f.motivo() == MotivoPerda.OUTRO && texto == null) throw new CampoInvalidoException("texto", "descreva o motivo");
        o.perdido(f.motivo(), texto);
        mudar(o, u, PERDIDO, texto == null ? f.motivo().name() : f.motivo() + ": " + texto);
        return resposta(o, u);
    }

    public Detalhe voltar(long id, Long versao) {
        Usuario u = logado.usuario();
        Orcamento o = operavel(id, versao, u);
        StatusOrcamento anterior = Funil.anterior(o.getStatus());
        if (anterior == NOVO) {
            String de = o.getVendedor() == null ? "fila" : o.getVendedor().getNome();
            registrar(o, u, Tipo.RESPONSAVEL, de, "fila", null, "devolvido para a fila");
            o.devolverParaFila();
        }
        mudar(o, u, anterior, "voltou uma etapa");
        return resposta(o, u);
    }

    public Detalhe reabrir(long id, String justificativa, Long versao) {
        Usuario u = soAdmin("Só o administrador reabre orçamentos fechados.");
        Orcamento o = buscar(id, versao);
        if (o.getStatus().aberto()) throw new RegraException(HttpStatus.CONFLICT, "O orçamento já está aberto.");
        String de = o.getStatus().name();
        o.reabrir();
        if (o.getStatus() != NOVO && o.getVendedor() == null) o.responsavel(u); // perdido direto da fila: quem reabre assume
        registrar(o, u, Tipo.REABERTO, de, o.getStatus().name(), null, justificativa.trim());
        return resposta(o, u);
    }

    public Detalhe editar(long id, EditarForm f) {
        Usuario u = logado.usuario();
        Orcamento o = Logado.admin(u) ? buscar(id, f.versao()) : operavel(id, f.versao(), u);
        if (!o.getStatus().aberto()) throw new RegraException(HttpStatus.CONFLICT, "Orçamento fechado não muda: reabra antes.");
        List<Orcamento.Item> novos = itens(f.itens());
        if (!novos.equals(o.getItens())) {
            o.itens(novos);
            registrar(o, u, Tipo.ITENS, null, null, null, novos.size() + " item(ns)");
        }
        o.observacao(texto(f.observacao()));
        return resposta(o, u);
    }

    // ---------- regras de acesso ----------

    /** Ver: administrador, responsável, ou card sem dono de uma frente que o vendedor atende (a fila aberta). */
    static boolean podeVer(Usuario u, Orcamento o) {
        return Logado.admin(u) || ehDele(u, o) || (o.getVendedor() == null && u.atende(o.getFrente()));
    }

    static boolean podeOperar(Usuario u, Orcamento o) {
        return Logado.admin(u) || ehDele(u, o);
    }

    private static boolean ehDele(Usuario u, Orcamento o) {
        return o.getVendedor() != null && o.getVendedor().getId().equals(u.getId());
    }

    private Orcamento visivel(long id, Usuario u) {
        Orcamento o = orcamentos.comCliente(id).orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
        if (!podeVer(u, o)) throw new RegraException(HttpStatus.FORBIDDEN, NAO_E_SEU);
        return o;
    }

    private Orcamento operavel(long id, Long versao, Usuario u) {
        Orcamento o = orcamentos.comCliente(id).orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
        if (!podeOperar(u, o)) {
            throw new RegraException(HttpStatus.FORBIDDEN, o.getVendedor() == null ? "Assuma o orçamento antes de mexer nele." : NAO_E_SEU);
        }
        if (o.isArquivado()) throw new RegraException(HttpStatus.CONFLICT, "Orçamento arquivado.");
        RegraException.conferirVersao(versao, o.getVersao());
        return o;
    }

    private Orcamento buscar(long id, Long versao) {
        Orcamento o = orcamentos.comCliente(id).orElseThrow(() -> new NaoEncontradoException("Orçamento não encontrado."));
        if (o.isArquivado()) throw new RegraException(HttpStatus.CONFLICT, "Orçamento arquivado.");
        RegraException.conferirVersao(versao, o.getVersao());
        return o;
    }

    private Usuario soAdmin(String mensagem) {
        Usuario u = logado.usuario();
        if (!Logado.admin(u)) throw new RegraException(HttpStatus.FORBIDDEN, mensagem);
        return u;
    }

    private Usuario vendedorDaFrente(long id, Frente frente) {
        Usuario v = clientes.vendedor(id);
        if (!Logado.admin(v) && !v.atende(frente)) throw new CampoInvalidoException("vendedorId", "este vendedor não atende esta frente");
        return v;
    }

    // ---------- apoio ----------

    private void mudar(Orcamento o, Usuario u, StatusOrcamento novo, String observacao) {
        String de = o.getStatus().name();
        o.mudarStatus(novo);
        registrar(o, u, Tipo.STATUS, de, novo.name(), null, observacao);
    }

    private void registrar(Orcamento o, Usuario u, Tipo tipo, String de, String para, BigDecimal valor, String observacao) {
        eventos.save(new OrcamentoEvento(o, u, tipo, curto(de), curto(para), valor, observacao == null ? null : observacao.substring(0, Math.min(300, observacao.length()))));
    }

    private LocalDate validade(LocalDate pedida) {
        LocalDate hoje = LocalDate.now(HorasUteis.FUSO);
        LocalDate v = pedida != null ? pedida : hoje.plusDays(configuracoes.atual().getValidadePropostaDias());
        if (v.isBefore(hoje)) throw new CampoInvalidoException("validade", "a validade não pode ser no passado");
        return v;
    }

    /** Item do catálogo leva o nome atual do produto (ativo); item avulso precisa de nome. */
    List<Orcamento.Item> itens(List<ItemForm> form) {
        List<String> slugs = form.stream().map(ItemForm::produtoSlug).filter(s -> s != null && !s.isBlank()).toList();
        Map<String, Produto> catalogo = produtos.findAllBySlugIn(slugs).stream().filter(Produto::isAtivo)
                .collect(Collectors.toMap(Produto::getSlug, Function.identity()));
        List<Orcamento.Item> itens = new ArrayList<>();
        for (int i = 0; i < form.size(); i++) {
            ItemForm f = form.get(i);
            if (f.produtoSlug() != null && !f.produtoSlug().isBlank()) {
                Produto p = catalogo.get(f.produtoSlug());
                if (p == null) throw new CampoInvalidoException("itens[" + i + "].produtoSlug", "produto fora do catálogo");
                itens.add(new Orcamento.Item(p.getSlug(), p.getNome(), f.quantidade()));
            } else {
                String nome = texto(f.produtoNome());
                if (nome == null) throw new CampoInvalidoException("itens[" + i + "].produtoNome", "informe o produto");
                itens.add(new Orcamento.Item(null, nome, f.quantidade()));
            }
        }
        return itens;
    }

    private Card card(Orcamento o, Usuario u, ConfiguracaoCrm cfg, Instant agora, LocalDate hoje) {
        List<Alerta> alertas = new ArrayList<>();
        if (o.getStatus() == NOVO && HorasUteis.entre(o.getStatusDesde(), agora, cfg.getExpediente()).compareTo(Duration.ofHours(cfg.getEsfriandoHoras())) > 0) {
            alertas.add(Alerta.ESFRIANDO);
        }
        if (o.getStatus() == PROPOSTA_ENVIADA && o.getStatusDesde().isBefore(agora.minus(Duration.ofDays(cfg.getSemRespostaDias())))) {
            alertas.add(Alerta.SEM_RESPOSTA);
        }
        if ((o.getStatus() == PROPOSTA_ENVIADA || o.getStatus() == NEGOCIACAO) && o.getValidadeProposta() != null && o.getValidadeProposta().isBefore(hoje)) {
            alertas.add(Alerta.PROPOSTA_VENCIDA);
        }
        return new Card(o.getId(), o.getPedido() == null ? null : o.getPedido().getId(), ClienteCard.de(o.getCliente()),
                o.getFrente(), o.getOrigem(), o.getStatus(), o.getStatusDesde(), PessoaDto.de(o.getVendedor()),
                o.getItens().stream().map(ItemDto::de).toList(), o.getValorProposta(), o.getValidadeProposta(),
                o.getValorFinal(), o.getFormaPagamento(), o.getEntregaPrevista(), o.getMotivoPerda(), o.getCriadoEm(),
                alertas, podeOperar(u, o), o.getVersao());
    }

    private static BigDecimal soma(List<BigDecimal> valores) {
        return valores.stream().filter(v -> v != null).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static String texto(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String curto(String s) {
        return s == null || s.length() <= 40 ? s : s.substring(0, 40);
    }
}
