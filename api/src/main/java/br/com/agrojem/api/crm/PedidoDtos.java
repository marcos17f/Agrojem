package br.com.agrojem.api.crm;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class PedidoDtos {
    private PedidoDtos() {}

    public record ItemPedido(
            @NotBlank @Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$", message = "produto inválido") @Size(max = 120) String slug,
            @Min(value = 1, message = "quantidade mínima 1") @Max(value = 999, message = "quantidade máxima 999") int quantidade) {}

    /** Carrinho do site. {@code empresa} é o campo invisível anti-robô: pessoa nunca preenche. */
    public record PedidoForm(
            @NotBlank(message = "informe seu nome") @Size(max = 120, message = "no máximo 120 caracteres") String nome,
            @NotBlank(message = "informe seu WhatsApp com DDD") @Size(max = 30) String whatsapp,
            @NotBlank(message = "informe sua cidade") @Size(max = 80, message = "no máximo 80 caracteres") String cidade,
            @Size(max = 1000, message = "no máximo 1000 caracteres") String observacao,
            boolean aceitaPromocoes,
            @NotEmpty(message = "o orçamento está vazio") @Size(max = 50, message = "no máximo 50 itens") List<@Valid ItemPedido> itens,
            @Size(max = 200) String empresa) {}

    /** {@code numero} null = não registrado (robô): o site abre o WhatsApp como antes. */
    public record PedidoRegistrado(Long numero, List<String> recusados) {}
}
