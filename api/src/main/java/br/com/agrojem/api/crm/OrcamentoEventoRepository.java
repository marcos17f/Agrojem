package br.com.agrojem.api.crm;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrcamentoEventoRepository extends JpaRepository<OrcamentoEvento, Long> {
    @Query("select e from OrcamentoEvento e left join fetch e.usuario where e.orcamento.id = :id order by e.id")
    List<OrcamentoEvento> historico(@Param("id") long orcamentoId);
}
