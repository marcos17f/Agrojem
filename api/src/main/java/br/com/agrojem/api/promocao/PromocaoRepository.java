package br.com.agrojem.api.promocao;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PromocaoRepository extends JpaRepository<Promocao, Long> {
    @EntityGraph(attributePaths = "produtos")
    List<Promocao> findAllByOrderByInicioDescIdDesc();

    @EntityGraph(attributePaths = "produtos")
    @Query("select p from Promocao p where p.ativa = true and p.inicio <= :hoje and p.fim >= :hoje order by p.fim asc, p.id asc")
    List<Promocao> vigentes(LocalDate hoje);

    boolean existsBySlug(String slug);

    @Modifying
    @Query("update Promocao p set p.ativa = false where p.ativa = true and p.fim < :hoje")
    int desativarVencidas(LocalDate hoje);
}
