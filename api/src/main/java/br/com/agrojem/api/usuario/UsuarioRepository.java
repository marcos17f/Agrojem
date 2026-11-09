package br.com.agrojem.api.usuario;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<Usuario> findAllByOrderByNomeAsc();

    /**
     * SELECT ... FOR UPDATE nos administradores ativos: duas desativações ao mesmo tempo esperam uma pela outra,
     * e a segunda já enxerga o resultado da primeira (nunca sobra zero ADMIN).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where u.perfil = br.com.agrojem.api.usuario.Usuario.Perfil.ADMIN and u.ativo = true")
    List<Usuario> travarAdminsAtivos();
}
