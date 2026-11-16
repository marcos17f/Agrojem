package br.com.agrojem.api.crm;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LancamentoRepository extends JpaRepository<Lancamento, Long> {
    List<Lancamento> findByDataBetweenOrderByDataDesc(LocalDate inicio, LocalDate fim);

    @Query("select coalesce(sum(l.valor), 0) from Lancamento l where l.tipo = :tipo and l.data between :inicio and :fim")
    BigDecimal somaPorTipo(@Param("tipo") TipoLancamento tipo, @Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);
}
