package br.com.agrojem.api.crm;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CompromissoRepository extends JpaRepository<Compromisso, Long> {
    /** Compromissos de um status (ex.: agendados), do mais cedo ao mais tarde, com cliente/vendedor/orçamento. */
    @Query("""
            select c from Compromisso c
            join fetch c.cliente left join fetch c.vendedor left join fetch c.orcamento
            where c.status = :status order by c.quando""")
    List<Compromisso> porStatus(@Param("status") Compromisso.Status status);
}
