package br.com.agrojem.api.crm;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoSiteRepository extends JpaRepository<PedidoSite, Long> {
    Optional<PedidoSite> findFirstByClienteIdAndAssinaturaAndCriadoEmAfterOrderByIdDesc(Long clienteId, String assinatura, Instant depoisDe);
}
