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
}
