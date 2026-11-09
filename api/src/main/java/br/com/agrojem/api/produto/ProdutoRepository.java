package br.com.agrojem.api.produto;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {
    @EntityGraph(attributePaths = "fotos")
    List<Produto> findAllByOrderByOrdemAscIdAsc();

    @EntityGraph(attributePaths = "fotos")
    List<Produto> findAllByAtivoTrueOrderByOrdemAscIdAsc();

    @EntityGraph(attributePaths = "fotos")
    Optional<Produto> findBySlugAndAtivoTrue(String slug);

    boolean existsBySlug(String slug);

    boolean existsByCategoriaSlug(String categoriaSlug);

    List<Produto> findAllBySlugIn(List<String> slugs);

    @Query("select coalesce(max(p.ordem), -1) + 1 from Produto p")
    int proximaOrdem();
}
