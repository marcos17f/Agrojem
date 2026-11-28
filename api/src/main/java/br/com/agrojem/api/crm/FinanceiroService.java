package br.com.agrojem.api.crm;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** DRE simples do mês: receita das vendas ganhas menos as despesas lançadas. ADMIN e FINANCEIRO (regra no SegurancaConfig). */
@Service
public class FinanceiroService {
    private final LancamentoRepository lancamentos;
    private final OrcamentoRepository orcamentos;

    FinanceiroService(LancamentoRepository lancamentos, OrcamentoRepository orcamentos) {
        this.lancamentos = lancamentos;
        this.orcamentos = orcamentos;
    }

    public record ResumoDto(BigDecimal receita, BigDecimal despesasFixas, BigDecimal despesasVariaveis, BigDecimal despesas,
                            BigDecimal lucro, Integer margem, long vendas, BigDecimal ticketMedio) {
        /** Pura (testável): junta receita e despesas no lucro, margem (%) e ticket médio. */
        static ResumoDto calcular(BigDecimal receita, BigDecimal fixas, BigDecimal variaveis, long vendas) {
            BigDecimal despesas = fixas.add(variaveis);
            BigDecimal lucro = receita.subtract(despesas);
            Integer margem = receita.signum() == 0 ? null
                    : lucro.multiply(BigDecimal.valueOf(100)).divide(receita, 0, RoundingMode.HALF_UP).intValue();
            BigDecimal ticket = vendas == 0 ? BigDecimal.ZERO : receita.divide(BigDecimal.valueOf(vendas), 2, RoundingMode.HALF_UP);
            return new ResumoDto(receita, fixas, variaveis, despesas, lucro, margem, vendas, ticket);
        }
    }

    public record LancamentoDto(Long id, String descricao, BigDecimal valor, TipoLancamento tipo, LocalDate data) {
        static LancamentoDto de(Lancamento l) {
            return new LancamentoDto(l.getId(), l.getDescricao(), l.getValor(), l.getTipo(), l.getData());
        }
    }

    @Transactional(readOnly = true)
    public ResumoDto resumo(YearMonth mes) {
        LocalDate inicio = mes.atDay(1);
        LocalDate fim = mes.atEndOfMonth();
        Instant inicioI = inicio.atStartOfDay(HorasUteis.FUSO).toInstant();
        Instant fimI = fim.plusDays(1).atStartOfDay(HorasUteis.FUSO).toInstant();
        var vendas = orcamentos.vendasGanhas(inicioI, fimI);
        BigDecimal fixas = lancamentos.somaPorTipo(TipoLancamento.FIXA, inicio, fim);
        BigDecimal variaveis = lancamentos.somaPorTipo(TipoLancamento.VARIAVEL, inicio, fim);
        return ResumoDto.calcular(vendas.getReceita(), fixas, variaveis, vendas.getVendas());
    }

    @Transactional(readOnly = true)
    public List<LancamentoDto> listar(YearMonth mes) {
        return lancamentos.findByDataBetweenOrderByDataDesc(mes.atDay(1), mes.atEndOfMonth()).stream().map(LancamentoDto::de).toList();
    }

    @Transactional
    public LancamentoDto criar(String descricao, BigDecimal valor, TipoLancamento tipo, LocalDate data) {
        return LancamentoDto.de(lancamentos.save(new Lancamento(descricao.trim(), valor, tipo, data)));
    }

    @Transactional
    public void excluir(long id) {
        lancamentos.deleteById(id);
    }
}
