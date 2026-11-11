package br.com.agrojem.api.crm;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CarteiraTransferenciaRepository extends JpaRepository<CarteiraTransferencia, Long> {
    List<CarteiraTransferencia> findByClienteIdOrderByIdDesc(Long clienteId);
}
