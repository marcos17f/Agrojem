package br.com.agrojem.api.loja;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class LojaDtos {
    private LojaDtos() {}

    public record Horario(
            @NotBlank(message = "informe os dias") @Size(max = 40) String dias,
            @NotBlank(message = "informe o horário") @Size(max = 40) String horas) {}

    public record Instagram(
            @NotBlank @Pattern(regexp = "^https://(www\\.)?instagram\\.com/.+", message = "use o link completo do Instagram") String agrojem,
            @NotBlank @Pattern(regexp = "^https://(www\\.)?instagram\\.com/.+", message = "use o link completo do Instagram") String multigraos) {}

    public record Endereco(
            @NotBlank(message = "informe a rua") @Size(max = 150) String rua,
            @NotBlank(message = "informe o bairro") @Size(max = 80) String bairro,
            @NotBlank(message = "informe a cidade") @Size(max = 80) String cidade,
            @NotBlank @Pattern(regexp = "^[A-Z]{2}$", message = "UF com 2 letras maiúsculas") String uf,
            @NotBlank @Pattern(regexp = "^\\d{5}-\\d{3}$", message = "CEP no formato 00000-000") String cep,
            String pais) {}

    public record Geo(
            @DecimalMin(value = "-90") @DecimalMax(value = "90") double lat,
            @DecimalMin(value = "-180") @DecimalMax(value = "180") double lng) {}

    /** Mesmo formato do objeto "site" do front (site.ts), só com os campos editáveis. Serve de entrada e saída. */
    public record LojaDto(
            @NotBlank @Pattern(regexp = "^55\\d{10,11}$", message = "WhatsApp com 55 + DDD + número, só dígitos") String whatsapp,
            @NotBlank(message = "informe o telefone para exibição") @Size(max = 30) String telefoneExibicao,
            @NotNull @Valid Endereco endereco,
            @NotNull @Valid Geo geo,
            @NotEmpty(message = "informe ao menos um horário") @Size(max = 7) List<@Valid Horario> horario,
            @NotEmpty(message = "informe ao menos uma cidade") @Size(max = 30) List<@NotBlank @Size(max = 60) String> regiaoAtendida,
            @NotNull @Valid Instagram instagram,
            /** Trava otimista (só o painel usa). */
            Long versao) {

        static LojaDto de(Loja l) {
            return new LojaDto(l.whatsapp, l.telefoneExibicao,
                    new Endereco(l.rua, l.bairro, l.cidade, l.uf, l.cep, "BR"),
                    new Geo(l.latitude, l.longitude), l.horario, l.regiaoAtendida, l.instagram, l.versao);
        }
    }
}
