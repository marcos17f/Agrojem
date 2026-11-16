package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.agrojem.api.crm.FinanceiroService.ResumoDto;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** Conta do DRE: lucro, margem (%) e ticket médio. */
class FinanceiroServiceTest {

    @Test
    void juntaReceitaEDespesasNoLucroMargemETicket() {
        ResumoDto r = ResumoDto.calcular(new BigDecimal("10000"), new BigDecimal("3000"), new BigDecimal("1000"), 5);
        assertThat(r.despesas()).isEqualByComparingTo("4000");
        assertThat(r.lucro()).isEqualByComparingTo("6000");
        assertThat(r.margem()).isEqualTo(60);
        assertThat(r.ticketMedio()).isEqualByComparingTo("2000.00");
    }

    @Test
    void semReceitaNaoDividePorZero() {
        ResumoDto r = ResumoDto.calcular(BigDecimal.ZERO, new BigDecimal("500"), BigDecimal.ZERO, 0);
        assertThat(r.lucro()).isEqualByComparingTo("-500");
        assertThat(r.margem()).isNull();
        assertThat(r.ticketMedio()).isEqualByComparingTo("0");
    }
}
