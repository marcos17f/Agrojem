package br.com.agrojem.api.loja;

import br.com.agrojem.api.comum.ConteudoAlterado;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.loja.LojaDtos.LojaDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Transactional
public class LojaController {
    private static final short ID = 1;
    private final LojaRepository lojas;
    private final ApplicationEventPublisher eventos;

    LojaController(LojaRepository lojas, ApplicationEventPublisher eventos) {
        this.lojas = lojas;
        this.eventos = eventos;
    }

    @GetMapping({"/v1/loja", "/v1/admin/loja"})
    @Transactional(readOnly = true)
    public LojaDto ler() {
        return LojaDto.de(buscar());
    }

    @PutMapping("/v1/admin/loja")
    public LojaDto salvar(@Valid @RequestBody LojaDto dto) {
        Loja l = buscar();
        RegraException.conferirVersao(dto.versao(), l.versao);
        l.whatsapp = dto.whatsapp();
        l.telefoneExibicao = dto.telefoneExibicao().trim();
        l.rua = dto.endereco().rua().trim();
        l.bairro = dto.endereco().bairro().trim();
        l.cidade = dto.endereco().cidade().trim();
        l.uf = dto.endereco().uf();
        l.cep = dto.endereco().cep();
        l.latitude = dto.geo().lat();
        l.longitude = dto.geo().lng();
        l.horario = List.copyOf(dto.horario());
        l.regiaoAtendida = dto.regiaoAtendida().stream().map(String::trim).toList();
        l.instagram = dto.instagram();
        l = lojas.saveAndFlush(l); // flush já incrementa a versão que volta para o painel
        eventos.publishEvent(ConteudoAlterado.de("loja"));
        return LojaDto.de(l);
    }

    private Loja buscar() {
        return lojas.findById(ID).orElseThrow(() -> new NaoEncontradoException("Dados da loja não cadastrados."));
    }
}
