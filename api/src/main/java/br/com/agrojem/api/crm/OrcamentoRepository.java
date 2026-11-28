package br.com.agrojem.api.crm;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrcamentoRepository extends JpaRepository<Orcamento, Long> {

    /** O quadro: tudo em aberto + o que fechou desde {@code fechadosDesde} (início do mês). Filtros e permissão no serviço. */
    @Query("""
            select o from Orcamento o join fetch o.cliente left join fetch o.vendedor
            where o.arquivado = false
              and (o.status not in (br.com.agrojem.api.crm.StatusOrcamento.GANHO, br.com.agrojem.api.crm.StatusOrcamento.PERDIDO)
                   or o.fechadoEm >= :fechadosDesde)
            order by o.criadoEm""")
    List<Orcamento> quadro(@Param("fechadosDesde") Instant fechadosDesde);

    @Query("select o from Orcamento o join fetch o.cliente left join fetch o.vendedor where o.id = :id")
    Optional<Orcamento> comCliente(@Param("id") long id);

    /** Propostas em aberto (esperando resposta): candidatas a follow-up. As que vencem antes aparecem primeiro. */
    @Query("""
            select o from Orcamento o join fetch o.cliente left join fetch o.vendedor
            where o.arquivado = false and o.valorProposta is not null
              and o.status in (br.com.agrojem.api.crm.StatusOrcamento.PROPOSTA_ENVIADA, br.com.agrojem.api.crm.StatusOrcamento.NEGOCIACAO)
            order by o.validadeProposta asc nulls last""")
    List<Orcamento> paraLembrar();

    @Query("select o from Orcamento o left join fetch o.vendedor where o.cliente.id = :clienteId order by o.id desc")
    List<Orcamento> doCliente(@Param("clienteId") long clienteId);

    List<Orcamento> findByPedidoIdOrderById(Long pedidoId);

    /** O cliente já tem card em andamento? (fechado = Ganho/Perdido). */
    boolean existsByClienteIdAndArquivadoFalseAndStatusNotIn(Long clienteId, java.util.Collection<StatusOrcamento> fechados);

    @Query("""
            select count(o) from Orcamento o
            where o.arquivado = false
              and o.status not in (br.com.agrojem.api.crm.StatusOrcamento.GANHO, br.com.agrojem.api.crm.StatusOrcamento.PERDIDO)""")
    long contarAbertosAdmin();

    @Query("""
            select count(o) from Orcamento o
            where o.arquivado = false
              and o.status not in (br.com.agrojem.api.crm.StatusOrcamento.GANHO, br.com.agrojem.api.crm.StatusOrcamento.PERDIDO)
              and (o.vendedor.id = :vendedorId or (o.vendedor is null and o.frente in :frentes))""")
    long contarAbertosVendedor(@Param("vendedorId") long vendedorId, @Param("frentes") java.util.Collection<Frente> frentes);

    @Query("""
            select count(o) from Orcamento o
            where o.arquivado = false
              and o.status not in (br.com.agrojem.api.crm.StatusOrcamento.GANHO, br.com.agrojem.api.crm.StatusOrcamento.PERDIDO)
              and o.vendedor.id = :vendedorId""")
    long contarAbertosProprios(@Param("vendedorId") long vendedorId);

    /** Receita e nº de vendas ganhas no período [inicio, fim) (evita dupla contagem às 00:00 do dia 1º). */
    @Query("""
            select coalesce(sum(o.valorFinal), 0) as receita, count(o) as vendas from Orcamento o
            where o.status = br.com.agrojem.api.crm.StatusOrcamento.GANHO and o.fechadoEm >= :inicio and o.fechadoEm < :fim""")
    VendasGanhas vendasGanhas(@Param("inicio") Instant inicio, @Param("fim") Instant fim);

    interface VendasGanhas {
        java.math.BigDecimal getReceita();
        long getVendas();
    }
}
