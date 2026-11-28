package br.com.agrojem.api.crm;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;

public interface CampanhaDestinatarioRepository extends JpaRepository<CampanhaDestinatario, Long> {
    /** O próximo da fila de uma campanha (SKIP LOCKED evita disparo duplicado se houver sobreposição de instâncias). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("select d from CampanhaDestinatario d where d.campanha.id = :campanhaId and d.enviadaEm is null order by d.id")
    Optional<CampanhaDestinatario> proximoPendente(@Param("campanhaId") long campanhaId, Limit limite);

    /** Quantas mensagens realmente saíram com sucesso desde {@code inicioDoDia} (falhas não queimam o teto diário). */
    long countByEnviadaEmGreaterThanEqualAndErroIsNull(Instant inicioDoDia);
}
