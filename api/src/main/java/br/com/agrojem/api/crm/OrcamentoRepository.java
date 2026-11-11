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

    @Query("select o from Orcamento o left join fetch o.vendedor where o.cliente.id = :clienteId order by o.id desc")
    List<Orcamento> doCliente(@Param("clienteId") long clienteId);

    List<Orcamento> findByPedidoIdOrderById(Long pedidoId);
}
