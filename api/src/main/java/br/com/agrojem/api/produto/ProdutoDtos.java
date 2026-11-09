package br.com.agrojem.api.produto;

import br.com.agrojem.api.produto.Produto.Credito;
import br.com.agrojem.api.produto.Produto.Especificacao;
import br.com.agrojem.api.produto.Produto.Foto;
import br.com.agrojem.api.produto.Produto.Video;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class ProdutoDtos {
    private ProdutoDtos() {}

    /** Ícones que o site sabe desenhar (src/components/Icone.tsx). */
    static final String ICONES = "drone|bateria|helice|bico|controle|aspersor|cano|gota|relogio|gado|bomba|semente|tora|folha|software";

    /**
     * Saída da API. Os campos com o mesmo nome do tipo Produto do site; "imagem" é a 1ª foto.
     * Campos nulos não vão no JSON (spring.jackson.default-property-inclusion=non_null), como o "opcional" do TypeScript.
     */
    public record ProdutoDto(
            Long id, String slug, String nome, String categoria, String divisao, String marca, String resumo,
            String descricao, List<String> destaques, List<Especificacao> especificacoes, String imagem,
            Credito credito, String heroImagem, Video video, Map<String, Object> vitrine, String icone, String selo,
            List<Foto> fotos, String metaTitulo, String metaDescricao, boolean ativo, boolean destaque, int ordem,
            Instant atualizadoEm, long versao) {

        static ProdutoDto de(Produto p) {
            List<Foto> fotos = List.copyOf(p.getFotos());
            return new ProdutoDto(p.getId(), p.getSlug(), p.getNome(), p.getCategoriaSlug(), p.getDivisao(), p.getMarca(),
                    p.getResumo(), p.getDescricao(), p.getDestaques(), p.getEspecificacoes(),
                    fotos.isEmpty() ? null : fotos.getFirst().url(), p.getCredito(), p.getHeroImagem(), p.getVideo(),
                    p.getVitrine(), p.getIcone(), p.getSelo(), fotos, p.getMetaTitulo(), p.getMetaDescricao(),
                    p.isAtivo(), p.isDestaque(), p.getOrdem(), p.getAtualizadoEm(), p.getVersao());
        }
    }

    /** Entrada do painel. Slug vazio = gerado a partir do nome. */
    public record ProdutoForm(
            @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$", message = "use só letras minúsculas, números e hífen") @Size(max = 120) String slug,
            @NotBlank(message = "informe o nome") @Size(max = 120, message = "no máximo 120 caracteres") String nome,
            @NotBlank(message = "escolha a categoria") String categoria,
            @NotBlank(message = "escolha a divisão") @Pattern(regexp = "agrojem|multigraos", message = "divisão inválida") String divisao,
            @NotBlank(message = "informe a marca") @Size(max = 80, message = "no máximo 80 caracteres") String marca,
            @NotBlank(message = "informe o resumo") @Size(max = 400, message = "no máximo 400 caracteres") String resumo,
            @NotBlank(message = "informe a descrição") @Size(max = 5000, message = "no máximo 5000 caracteres") String descricao,
            @NotNull @Size(max = 10, message = "no máximo 10 destaques") List<@NotBlank(message = "destaque vazio") @Size(max = 120) String> destaques,
            @Size(max = 20, message = "no máximo 20 especificações") List<@Valid Especificacao> especificacoes,
            @NotBlank(message = "escolha o ícone") @Pattern(regexp = ICONES, message = "ícone inválido") String icone,
            @Size(max = 40, message = "no máximo 40 caracteres") String selo,
            @Size(max = 70, message = "no máximo 70 caracteres") String metaTitulo,
            @Size(max = 170, message = "no máximo 170 caracteres") String metaDescricao,
            @NotNull @Size(max = 6, message = "no máximo 6 fotos") List<@Valid Foto> fotos,
            boolean destaque,
            /** Versão que o painel abriu (trava otimista); nula = sem conferência. */
            Long versao) {}

    public record AtivoForm(boolean ativo) {}

    public record DestaqueForm(boolean destaque) {}
}
