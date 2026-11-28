package br.com.agrojem.api.crm;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CampanhaRepository extends JpaRepository<Campanha, Long> {
    List<Campanha> findAllByOrderByIdDesc();

    boolean existsByStatus(StatusCampanha status);

    /** A próxima campanha cujo horário de envio já chegou (fila do agendador). */
    @Query("""
            select c from Campanha c
            where c.status = br.com.agrojem.api.crm.StatusCampanha.ENVIANDO and c.proximoEnvioEm <= :agora
            order by c.proximoEnvioEm asc""")
    Optional<Campanha> proximaParaEnviar(@Param("agora") Instant agora, Limit limite);

    @Modifying
    @Query("update Campanha c set c.enviados = c.enviados + 1 where c.id = :id")
    void incrementarEnviados(@Param("id") long id);
}
