package br.com.agrojem.api.crm;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MensagemWhatsappRepository extends JpaRepository<MensagemWhatsapp, Long> {
    boolean existsByWaId(String waId);

    /** Já existe esta mesma saída recente? (eco do webhook de algo que o próprio sistema enviou sem id). */
    boolean existsByClienteIdAndEntradaFalseAndTextoAndCriadaEmAfter(long clienteId, String texto, Instant desde);

    List<MensagemWhatsapp> findByClienteIdOrderByCriadaEmAsc(long clienteId);

    @Modifying
    @Query("update MensagemWhatsapp m set m.lida = true where m.cliente.id = :clienteId and m.entrada = true and m.lida = false")
    void marcarLidas(@Param("clienteId") long clienteId);

    /** Uma linha por cliente com conversa: a última mensagem e quantas recebidas estão sem ler. visivelPara 0 = admin (todos). */
    @Query(nativeQuery = true, value = """
            select c.id as clienteId, c.nome as nome, c.whatsapp as whatsapp,
                   m.texto as ultimoTexto, m.criada_em as ultimoEm,
                   (select count(*) from mensagem_whatsapp x where x.cliente_id = c.id and x.entrada and not x.lida) as naoLidas
            from cliente c
            join lateral (
                select texto, criada_em from mensagem_whatsapp mm
                where mm.cliente_id = c.id order by mm.criada_em desc limit 1
            ) m on true
            where (:visivelPara = 0 or c.vendedor_id is null or c.vendedor_id = :visivelPara)
            order by m.criada_em desc""")
    List<ConversaView> conversas(@Param("visivelPara") long visivelPara);

    /** Projeção da lista de conversas (aliases da query nativa batem com os getters). */
    interface ConversaView {
        Long getClienteId();
        String getNome();
        String getWhatsapp();
        String getUltimoTexto();
        Instant getUltimoEm();
        long getNaoLidas();
    }
}
