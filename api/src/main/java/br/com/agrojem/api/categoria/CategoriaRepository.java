package br.com.agrojem.api.categoria;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, String> {
    List<Categoria> findAllByOrderByOrdemAscNomeAsc();
}
