package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.crm.ConfiguracaoCrm.Expediente;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Prazos do funil e expediente. Só ADMIN (regra no SegurancaConfig). */
@RestController
@Transactional
public class ConfiguracaoCrmController {
    private static final String HORA = "^([01]\\d|2[0-3]):[0-5]\\d$";

    public record ExpedienteDto(
            @Min(value = 1, message = "dia inválido") @Max(value = 7, message = "dia inválido") int dia,
            @NotNull @Pattern(regexp = HORA, message = "hora no formato 00:00") String inicio,
            @NotNull @Pattern(regexp = HORA, message = "hora no formato 00:00") String fim) {}

    public record ConfiguracaoDto(
            @Min(value = 1, message = "entre 1 e 90 dias") @Max(value = 90, message = "entre 1 e 90 dias") int validadePropostaDias,
            @Min(value = 1, message = "entre 1 e 72 horas") @Max(value = 72, message = "entre 1 e 72 horas") int esfriandoHoras,
            @Min(value = 1, message = "entre 1 e 60 dias") @Max(value = 60, message = "entre 1 e 60 dias") int semRespostaDias,
            @Min(value = 3, message = "entre 3 e 60 meses") @Max(value = 60, message = "entre 3 e 60 meses") int retencaoMeses,
            @NotNull @Size(min = 1, max = 7, message = "informe de 1 a 7 dias de expediente") List<@Valid ExpedienteDto> expediente,
            Long versao) {
        static ConfiguracaoDto de(ConfiguracaoCrm c) {
            return new ConfiguracaoDto(c.validadePropostaDias, c.esfriandoHoras, c.semRespostaDias, c.retencaoMeses,
                    c.expediente.stream().map(e -> new ExpedienteDto(e.dia(), e.inicio(), e.fim())).toList(), c.versao);
        }
    }

    private final ConfiguracaoCrmRepository configuracoes;

    ConfiguracaoCrmController(ConfiguracaoCrmRepository configuracoes) {
        this.configuracoes = configuracoes;
    }

    @GetMapping("/v1/admin/crm/configuracao")
    @Transactional(readOnly = true)
    public ConfiguracaoDto ler() {
        return ConfiguracaoDto.de(configuracoes.atual());
    }

    @PutMapping("/v1/admin/crm/configuracao")
    public ConfiguracaoDto salvar(@Valid @RequestBody ConfiguracaoDto dto) {
        var dias = new HashSet<Integer>();
        for (ExpedienteDto e : dto.expediente()) {
            if (!dias.add(e.dia())) throw new RegraException(HttpStatus.BAD_REQUEST, "Cada dia da semana aparece uma vez só no expediente.");
            if (!LocalTime.parse(e.inicio()).isBefore(LocalTime.parse(e.fim()))) {
                throw new RegraException(HttpStatus.BAD_REQUEST, "No expediente, o início precisa ser antes do fim.");
            }
        }
        ConfiguracaoCrm c = configuracoes.atual();
        RegraException.conferirVersao(dto.versao(), c.versao);
        c.validadePropostaDias = dto.validadePropostaDias();
        c.esfriandoHoras = dto.esfriandoHoras();
        c.semRespostaDias = dto.semRespostaDias();
        c.retencaoMeses = dto.retencaoMeses();
        c.expediente = dto.expediente().stream().sorted(java.util.Comparator.comparingInt(ExpedienteDto::dia))
                .map(e -> new Expediente(e.dia(), e.inicio(), e.fim())).toList();
        return ConfiguracaoDto.de(configuracoes.saveAndFlush(c));
    }
}
