package br.com.agrojem.api.crm;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CampanhaDestinatarioRepository extends JpaRepository<CampanhaDestinatario, Long> {
    /** O próximo da fila de uma campanha (ainda não enviado). */
    @Query("select d from CampanhaDestinatario d join fetch d.cliente where d.campanha.id = :campanhaId and d.enviadaEm is null order by d.id")
    Optional<CampanhaDestinatario> proximoPendente(@Param("campanhaId") long campanhaId, Limit limite);

    /** Quantas mensagens já saíram desde {@code inicioDoDia} (teto diário anti-ban). */
    long countByEnviadaEmGreaterThanEqual(Instant inicioDoDia);
}
