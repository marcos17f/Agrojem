package br.com.agrojem.api.crm;

import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Minimização (LGPD): quem só deixou um pedido no site, nunca comprou, não aceitou promoções, não tem vendedor e não
 * teve movimento no prazo (configuração "retencaoMeses") é anonimizado; os orçamentos dele são arquivados.
 * Os números agregados continuam contando, sem nome nem WhatsApp.
 */
@Component
public class RetencaoCrm {
    private static final Logger log = LoggerFactory.getLogger(RetencaoCrm.class);
    private final EntityManager em;
    private final ConfiguracaoCrmRepository configuracoes;

    RetencaoCrm(EntityManager em, ConfiguracaoCrmRepository configuracoes) {
        this.em = em;
        this.configuracoes = configuracoes;
    }

    /** Roda às 07:30 (horário da loja, quando a API está acordada no plano grátis). */
    @Scheduled(cron = "0 30 7 * * *", zone = "America/Fortaleza")
    @Transactional
    public int aplicar() {
        Instant corte = ZonedDateTime.now(HorasUteis.FUSO).minusMonths(configuracoes.atual().getRetencaoMeses()).toInstant();
        List<Cliente> alvos = em.createQuery("""
                        select c from Cliente c
                        where c.anonimizadoEm is null and c.origem = br.com.agrojem.api.crm.Origem.SITE
                          and c.vendedor is null and c.aceitaPromocoes = false and c.atualizadoEm < :corte
                          and not exists (select o from Orcamento o where o.cliente = c and (o.atualizadoEm >= :corte
                              or o.status not in (br.com.agrojem.api.crm.StatusOrcamento.NOVO, br.com.agrojem.api.crm.StatusOrcamento.PERDIDO)))""",
                        Cliente.class)
                .setParameter("corte", corte).getResultList();
        if (!alvos.isEmpty()) {
            anonimizar(alvos);
            log.info("Retenção do CRM: {} cliente(s) anonimizado(s).", alvos.size());
        }
        return alvos.size();
    }

    /** Também usado no pedido do titular (LGPD): arquiva os orçamentos, apaga o chat e as observações, anonimiza o cadastro. */
    @Transactional
    void anonimizar(List<Cliente> alvos) {
        em.createQuery("update Orcamento o set o.arquivado = true, o.observacao = null where o.cliente in :alvos")
                .setParameter("alvos", alvos).executeUpdate();
        em.createQuery("update Compromisso cp set cp.observacao = null where cp.cliente in :alvos")
                .setParameter("alvos", alvos).executeUpdate();
        em.createQuery("delete from MensagemWhatsapp m where m.cliente in :alvos")
                .setParameter("alvos", alvos).executeUpdate();
        for (Cliente c : alvos) c.anonimizar();
    }
}
