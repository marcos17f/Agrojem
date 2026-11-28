package br.com.agrojem.api.promocao;

import br.com.agrojem.api.produto.Produto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class PromocaoDtos {
    private PromocaoDtos() {}

    /** "produtos" leva só os slugs: o site já tem os dados dos produtos. */
    public record PromocaoDto(
            Long id, String slug, String titulo, String descricao, String banner, String condicao,
            LocalDate inicio, LocalDate fim, boolean ativa, String status, List<String> produtos, long versao) {

        static PromocaoDto de(Promocao p, LocalDate hoje) {
            return new PromocaoDto(p.getId(), p.getSlug(), p.getTitulo(), p.getDescricao(), p.getBanner(), p.getCondicao(),
                    p.getInicio(), p.getFim(), p.isAtiva(), p.status(hoje),
                    p.getProdutos().stream().map(Produto::getSlug).toList(), p.getVersao());
        }
    }

    public record PromocaoForm(
            @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$", message = "use só letras minúsculas, números e hífen") @Size(max = 120) String slug,
            @NotBlank(message = "informe o título") @Size(max = 120, message = "no máximo 120 caracteres") String titulo,
            @NotBlank(message = "informe a descrição") @Size(max = 1000, message = "no máximo 1000 caracteres") String descricao,
            @Pattern(regexp = "^$|^(/[^/]|https://).+", message = "endereço do banner inválido") @Size(max = 500) String banner,
            @NotBlank(message = "informe a condição (ex.: Kit com R$ 9.000 de desconto)") @Size(max = 200, message = "no máximo 200 caracteres") String condicao,
            @NotNull(message = "informe o início") LocalDate inicio,
            @NotNull(message = "informe o fim") LocalDate fim,
            boolean ativa,
            @NotNull @Size(max = 50, message = "no máximo 50 produtos") List<String> produtos,
            Long versao) {}

    public record AtivaForm(boolean ativa) {}
}
