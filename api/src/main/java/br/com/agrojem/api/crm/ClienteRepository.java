package br.com.agrojem.api.crm;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    Optional<Cliente> findByWhatsapp(String whatsapp);

    /** Serializa criação/atualização concorrente por número de WhatsApp até o fim da transação. */
    @Query(nativeQuery = true, value = "select pg_advisory_xact_lock(hashtext(:whatsapp))::text")
    String travarPorWhatsapp(@Param("whatsapp") String whatsapp);

    /** Público das campanhas: quem aceitou receber promoções e não foi arquivado (LGPD). */
    List<Cliente> findByAceitaPromocoesTrueAndArquivadoFalse();

    long countByAceitaPromocoesTrueAndArquivadoFalse();

    /**
     * Lista do painel. {@code visivelPara} = id do vendedor logado (só a carteira dele e os sem dono) ou 0 (admin: todos).
     * {@code vendedorId} = filtro por carteira (0 = qualquer; -1 = sem dono). {@code busca} = "%texto%" ou "".
     */
    @Query("""
            select c from Cliente c left join fetch c.vendedor v
            where c.arquivado = :arquivados
              and (:visivelPara = 0 or v is null or v.id = :visivelPara)
              and (:vendedorId = 0 or (:vendedorId = -1 and v is null) or v.id = :vendedorId)
              and (:busca = '' or lower(c.nome) like :busca or c.whatsapp like :busca or lower(c.cidade) like :busca)
            order by c.nome""")
    List<Cliente> buscar(@Param("arquivados") boolean arquivados, @Param("visivelPara") long visivelPara,
                         @Param("vendedorId") long vendedorId, @Param("busca") String busca, Limit limite);
}
