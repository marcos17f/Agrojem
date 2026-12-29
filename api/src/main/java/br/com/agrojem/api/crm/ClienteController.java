package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.ClienteDtos.ArquivadoForm;
import br.com.agrojem.api.crm.ClienteDtos.CarteiraForm;
import br.com.agrojem.api.crm.ClienteDtos.ClienteDto;
import br.com.agrojem.api.crm.ClienteDtos.ClienteForm;
import br.com.agrojem.api.crm.ClienteDtos.ClienteResumo;
import br.com.agrojem.api.crm.ClienteDtos.ExportacaoDto;
import br.com.agrojem.api.crm.ClienteDtos.VendedorDto;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Sem DELETE: cliente é arquivado. Visibilidade e carteira conferidas no ClienteService. */
@RestController
public class ClienteController {
    private final ClienteService servico;

    ClienteController(ClienteService servico) {
        this.servico = servico;
    }

    @GetMapping("/v1/admin/crm/clientes")
    public List<ClienteResumo> listar(@RequestParam(required = false) String busca, @RequestParam(required = false) Long vendedor,
                                      @RequestParam(defaultValue = "false") boolean arquivados) {
        return servico.listar(busca, vendedor, arquivados);
    }

    @GetMapping("/v1/admin/crm/clientes/{id}")
    public ClienteDto ficha(@PathVariable long id) {
        return servico.ficha(id);
    }

    @PostMapping("/v1/admin/crm/clientes")
    @ResponseStatus(HttpStatus.CREATED)
    public ClienteDto criar(@Valid @RequestBody ClienteForm form) {
        return servico.criar(form);
    }

    @PutMapping("/v1/admin/crm/clientes/{id}")
    public ClienteDto editar(@PathVariable long id, @Valid @RequestBody ClienteForm form) {
        return servico.editar(id, form);
    }

    @PutMapping("/v1/admin/crm/clientes/{id}/carteira")
    public ClienteDto transferir(@PathVariable long id, @RequestBody CarteiraForm form) {
        return servico.transferir(id, form.vendedorId());
    }

    @PatchMapping("/v1/admin/crm/clientes/{id}/arquivado")
    public ClienteDto arquivar(@PathVariable long id, @RequestBody ArquivadoForm form) {
        return servico.arquivar(id, form.arquivado());
    }

    /** LGPD: exportação a pedido do titular (JSON). */
    @GetMapping("/v1/admin/crm/clientes/{id}/exportar")
    public ExportacaoDto exportar(@PathVariable long id) {
        return servico.exportar(id);
    }

    /** LGPD: anonimização a pedido do titular. Não tem volta. */
    @PostMapping("/v1/admin/crm/clientes/{id}/anonimizar")
    public ClienteDto anonimizar(@PathVariable long id) {
        return servico.anonimizar(id);
    }

    @GetMapping("/v1/admin/crm/vendedores")
    public List<VendedorDto> vendedores() {
        return servico.vendedores();
    }
}
