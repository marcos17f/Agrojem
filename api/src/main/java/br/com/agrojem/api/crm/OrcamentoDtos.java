package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.ClienteDtos.PessoaDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class OrcamentoDtos {
    private OrcamentoDtos() {}

    public enum Alerta { ESFRIANDO, SEM_RESPOSTA, PROPOSTA_VENCIDA }

    public record ClienteCard(Long id, String nome, String cidade, String uf, String whatsapp) {
        static ClienteCard de(Cliente c) {
            return new ClienteCard(c.getId(), c.getNome(), c.getCidade(), c.getUf(), c.getWhatsapp());
        }
    }

    public record ItemDto(String produtoSlug, String produtoNome, int quantidade) {
        static ItemDto de(Orcamento.Item i) {
            return new ItemDto(i.produtoSlug(), i.produtoNome(), i.quantidade());
        }
    }

    /** Card do funil. {@code podeOperar} só ajuda a tela a mostrar os botões: a API confere de novo em cada ação. */
    public record Card(Long id, Long pedido, ClienteCard cliente, Frente frente, Origem origem, StatusOrcamento status,
                       Instant statusDesde, PessoaDto vendedor, List<ItemDto> itens, BigDecimal valorProposta,
                       LocalDate validadeProposta, BigDecimal valorFinal, FormaPagamento formaPagamento,
                       LocalDate entregaPrevista, MotivoPerda motivoPerda, Instant criadoEm, List<Alerta> alertas,
                       boolean podeOperar, long versao) {}

    public record Numeros(long novosHoje, long emAberto, BigDecimal valorEmNegociacao, long ganhosMes,
                          BigDecimal valorGanhoMes, Integer conversaoMes) {}

    public record Quadro(Numeros numeros, List<Card> cards, int validadePadraoDias) {}

    public record EventoDto(OrcamentoEvento.Tipo tipo, PessoaDto usuario, String de, String para, BigDecimal valor,
                            String observacao, Instant em) {
        static EventoDto de(OrcamentoEvento e) {
            return new EventoDto(e.getTipo(), PessoaDto.de(e.getUsuario()), e.getDe(), e.getPara(), e.getValor(),
                    e.getObservacao(), e.getCriadoEm());
        }
    }

    public record Detalhe(Card card, String observacao, Instant primeiraRespostaEm, Instant propostaEm, Instant fechadoEm,
                          String motivoPerdaTexto, List<EventoDto> historico) {}

    /** Resumo na ficha do cliente. */
    public record OrcamentoResumo(Long id, Frente frente, StatusOrcamento status, PessoaDto vendedor,
                                  BigDecimal valorProposta, BigDecimal valorFinal, Instant criadoEm, Instant fechadoEm) {
        static OrcamentoResumo de(Orcamento o) {
            return new OrcamentoResumo(o.getId(), o.getFrente(), o.getStatus(), PessoaDto.de(o.getVendedor()),
                    o.getValorProposta(), o.getValorFinal(), o.getCriadoEm(), o.getFechadoEm());
        }
    }

    // ---------- formulários ----------

    private static final String DINHEIRO = "valor com até 2 casas decimais";

    public record ItemForm(
            @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$", message = "produto inválido") @Size(max = 120) String produtoSlug,
            @Size(max = 120, message = "no máximo 120 caracteres") String produtoNome,
            @Min(value = 1, message = "quantidade mínima 1") @Max(value = 9999, message = "quantidade máxima 9999") int quantidade) {}

    public record NovoOrcamentoForm(
            @NotNull(message = "escolha o cliente") Long clienteId,
            @NotNull(message = "escolha a frente") Frente frente,
            @NotNull(message = "escolha a origem") Origem origem,
            @NotEmpty(message = "inclua pelo menos um item") @Size(max = 50, message = "no máximo 50 itens") List<@Valid ItemForm> itens,
            @Size(max = 1000, message = "no máximo 1000 caracteres") String observacao,
            /** Só o administrador escolhe o vendedor; null = carteira do cliente ou fila da frente. */
            Long vendedorId) {}

    public record EditarForm(
            @NotEmpty(message = "inclua pelo menos um item") @Size(max = 50, message = "no máximo 50 itens") List<@Valid ItemForm> itens,
            @Size(max = 1000, message = "no máximo 1000 caracteres") String observacao,
            Long versao) {}

    public record VersaoForm(Long versao) {}

    public record PropostaForm(
            @NotNull(message = "informe o valor total") @DecimalMin(value = "0.01", message = "o valor precisa ser maior que zero") @Digits(integer = 12, fraction = 2, message = DINHEIRO) BigDecimal valor,
            /** null = hoje + a validade padrão das configurações. */
            LocalDate validade,
            Long versao) {}

    public record GanhoForm(
            @NotNull(message = "informe o valor final") @DecimalMin(value = "0.01", message = "o valor precisa ser maior que zero") @Digits(integer = 12, fraction = 2, message = DINHEIRO) BigDecimal valorFinal,
            @NotNull(message = "escolha a forma de pagamento") FormaPagamento formaPagamento,
            @NotNull(message = "informe a data prevista de entrega") LocalDate entregaPrevista,
            Long versao) {}

    public record PerdidoForm(
            @NotNull(message = "escolha o motivo") MotivoPerda motivo,
            @Size(max = 300, message = "no máximo 300 caracteres") String texto,
            Long versao) {}

    public record ReabrirForm(
            @NotBlank(message = "informe a justificativa") @Size(max = 300, message = "no máximo 300 caracteres") String justificativa,
            Long versao) {}

    public record ResponsavelForm(@NotNull(message = "escolha o vendedor") Long vendedorId, Long versao) {}
}
