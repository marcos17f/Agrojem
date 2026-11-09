package br.com.agrojem.api.categoria;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public final class CategoriaDtos {
    private CategoriaDtos() {}

    public record CategoriaDto(String slug, String nome, String descricao, int ordem, boolean protegida) {
        static CategoriaDto de(Categoria c) {
            return new CategoriaDto(c.getSlug(), c.getNome(), c.getDescricao(), c.getOrdem(), c.isProtegida());
        }
    }

    /** Slug só vale na criação; se vier vazio, é gerado a partir do nome. */
    public record CategoriaForm(
            @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$", message = "use só letras minúsculas, números e hífen") @Size(max = 60) String slug,
            @NotBlank(message = "informe o nome") @Size(max = 80, message = "no máximo 80 caracteres") String nome,
            @NotBlank(message = "informe a descrição") @Size(max = 300, message = "no máximo 300 caracteres") String descricao,
            @PositiveOrZero(message = "a ordem não pode ser negativa") int ordem) {}
}
