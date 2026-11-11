package br.com.agrojem.api.crm;

import br.com.agrojem.api.categoria.Categoria;
import br.com.agrojem.api.categoria.CategoriaRepository;
import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.Limitador;
import br.com.agrojem.api.crm.PedidoDtos.ItemPedido;
import br.com.agrojem.api.crm.PedidoDtos.PedidoForm;
import br.com.agrojem.api.crm.PedidoDtos.PedidoRegistrado;
import br.com.agrojem.api.produto.Produto;
import br.com.agrojem.api.produto.ProdutoRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pedido do carrinho do site: vira um orçamento por frente, no funil, antes de o WhatsApp abrir.
 * Público, então: limite por IP e por número, campo invisível anti-robô e o mesmo carrinho reenviado em seguida
 * (clique duplo) devolve o mesmo número de pedido.
 */
@Service
@Transactional
public class PedidoService {
    private static final Duration JANELA_REPETIDO = Duration.ofMinutes(2);

    private final ClienteService clientes;
    private final OrcamentoService orcamentos;
    private final PedidoSiteRepository pedidos;
    private final ProdutoRepository produtos;
    private final CategoriaRepository categorias;
    private final Limitador limitador;

    PedidoService(ClienteService clientes, OrcamentoService orcamentos, PedidoSiteRepository pedidos,
                  ProdutoRepository produtos, CategoriaRepository categorias, Limitador limitador) {
        this.clientes = clientes;
        this.orcamentos = orcamentos;
        this.pedidos = pedidos;
        this.produtos = produtos;
        this.categorias = categorias;
        this.limitador = limitador;
    }

    public PedidoRegistrado registrar(PedidoForm f, String ip) {
        limitador.verificar("pedido", ip, 10, Duration.ofHours(1));
        if (f.empresa() != null && !f.empresa().isBlank()) return new PedidoRegistrado(null, List.of()); // robô: não grava
        String whatsapp = Whatsapp.normalizar(f.whatsapp());
        if (whatsapp == null) throw new CampoInvalidoException("whatsapp", "WhatsApp inválido: informe DDD + número");
        limitador.verificar("pedido-numero", whatsapp, 5, Duration.ofHours(1));

        // só produtos ativos do catálogo; os demais voltam em "recusados" (o site avisa) e o resto segue
        Map<String, Integer> quantidades = new java.util.LinkedHashMap<>();
        f.itens().forEach(i -> quantidades.merge(i.slug(), i.quantidade(), Integer::sum));
        Map<String, Produto> catalogo = produtos.findAllBySlugIn(List.copyOf(quantidades.keySet())).stream()
                .filter(Produto::isAtivo).collect(Collectors.toMap(Produto::getSlug, Function.identity()));
        List<String> recusados = quantidades.keySet().stream().filter(s -> !catalogo.containsKey(s)).toList();
        if (recusados.size() == quantidades.size()) throw new CampoInvalidoException("itens", "nenhum produto do orçamento está mais disponível");

        Map<String, Frente> frenteDaCategoria = categorias.findAll().stream().collect(Collectors.toMap(Categoria::getSlug, Categoria::getFrente));
        Map<Frente, List<Orcamento.Item>> porFrente = new EnumMap<>(Frente.class);
        quantidades.forEach((slug, qtd) -> {
            Produto p = catalogo.get(slug);
            if (p == null) return;
            porFrente.computeIfAbsent(frenteDaCategoria.get(p.getCategoriaSlug()), k -> new ArrayList<>())
                    .add(new Orcamento.Item(p.getSlug(), p.getNome(), Math.min(qtd, 9999)));
        });

        Cliente cliente = clientes.doPedidoDoSite(f.nome().trim(), whatsapp, f.cidade().trim(), null, f.aceitaPromocoes());
        String assinatura = assinatura(porFrente);
        var repetido = pedidos.findFirstByClienteIdAndAssinaturaAndCriadoEmAfterOrderByIdDesc(
                cliente.getId(), assinatura, Instant.now().minus(JANELA_REPETIDO));
        if (repetido.isPresent()) return new PedidoRegistrado(repetido.get().getId(), recusados);

        PedidoSite pedido = pedidos.save(new PedidoSite(cliente, assinatura));
        String obs = f.observacao() == null || f.observacao().isBlank() ? null : f.observacao().trim();
        porFrente.forEach((frente, itens) -> {
            Orcamento o = new Orcamento(cliente, frente, Origem.SITE, pedido);
            o.itens(itens);
            o.observacao(obs);
            orcamentos.abrir(o, orcamentos.daCarteira(cliente, frente), null);
        });
        return new PedidoRegistrado(pedido.getId(), recusados);
    }

    private static String assinatura(Map<Frente, List<Orcamento.Item>> porFrente) {
        String texto = porFrente.values().stream().flatMap(List::stream)
                .map(i -> i.produtoSlug() + "x" + i.quantidade()).sorted().collect(Collectors.joining(","));
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
