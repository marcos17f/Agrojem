package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.FinanceiroService.LancamentoDto;
import br.com.agrojem.api.crm.FinanceiroService.ResumoDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Financeiro do mês: DRE simples + despesas. ADMIN e FINANCEIRO (regra no SegurancaConfig). */
@RestController
@RequestMapping("/v1/admin/financeiro")
public class FinanceiroController {
    private final FinanceiroService servico;

    FinanceiroController(FinanceiroService servico) {
        this.servico = servico;
    }

    public record PainelDto(ResumoDto resumo, List<LancamentoDto> lancamentos) {}

    public record LancamentoForm(
            @NotBlank(message = "descreva a despesa") @Size(max = 160) String descricao,
            @NotNull(message = "informe o valor") @DecimalMin(value = "0.01", message = "valor maior que zero") @Digits(integer = 12, fraction = 2) BigDecimal valor,
            @NotNull(message = "escolha fixa ou variável") TipoLancamento tipo,
            @NotNull(message = "informe a data") LocalDate data) {}

    @GetMapping
    public PainelDto painel(@RequestParam(required = false) String mes) {
        YearMonth ym = mesOuAtual(mes);
        return new PainelDto(servico.resumo(ym), servico.listar(ym));
    }

    /** "2026-11" → aquele mês; vazio ou inválido → mês atual (não estoura 500). */
    private static YearMonth mesOuAtual(String mes) {
        if (mes == null || mes.isBlank()) return YearMonth.now(HorasUteis.FUSO);
        try {
            return YearMonth.parse(mes);
        } catch (java.time.format.DateTimeParseException e) {
            return YearMonth.now(HorasUteis.FUSO);
        }
    }

    @PostMapping("/lancamentos")
    @ResponseStatus(HttpStatus.CREATED)
    public LancamentoDto criar(@Valid @RequestBody LancamentoForm form) {
        return servico.criar(form.descricao(), form.valor(), form.tipo(), form.data());
    }

    @DeleteMapping("/lancamentos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable long id) {
        servico.excluir(id);
    }
}
