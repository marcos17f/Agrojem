package br.com.agrojem.api.crm;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CarteiraTransferenciaRepository extends JpaRepository<CarteiraTransferencia, Long> {
    @Query("select t from CarteiraTransferencia t left join fetch t.de left join fetch t.para join fetch t.usuario where t.cliente.id = :clienteId order by t.id desc")
    List<CarteiraTransferencia> findByClienteIdOrderByIdDesc(@Param("clienteId") Long clienteId);
}
