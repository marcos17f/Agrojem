package br.com.agrojem.api.crm;

import java.time.Instant;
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

    /** Exportação LGPD: todos os compromissos do cliente, com vendedor e orçamento. */
    @Query("""
            select c from Compromisso c
            join fetch c.cliente left join fetch c.vendedor left join fetch c.orcamento
            where c.cliente.id = :clienteId order by c.quando""")
    List<Compromisso> doCliente(@Param("clienteId") long clienteId);

    @Query("""
            select count(c) from Compromisso c
            where c.status = br.com.agrojem.api.crm.Compromisso$Status.AGENDADO
              and c.quando >= :inicio and c.quando < :fim""")
    long contarAgendadosAdmin(@Param("inicio") Instant inicio, @Param("fim") Instant fim);

    @Query("""
            select count(c) from Compromisso c left join c.vendedor v join c.cliente cl left join cl.vendedor cv
            where c.status = br.com.agrojem.api.crm.Compromisso$Status.AGENDADO
              and c.quando >= :inicio and c.quando < :fim
              and (v.id = :vendedorId or (v is null and (cv is null or cv.id = :vendedorId)))""")
    long contarAgendadosVendedor(@Param("vendedorId") long vendedorId, @Param("inicio") Instant inicio, @Param("fim") Instant fim);
}
