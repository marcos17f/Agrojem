package br.com.agrojem.api.crm;

import br.com.agrojem.api.comum.Limitador;
import br.com.agrojem.api.crm.PedidoDtos.PedidoForm;
import br.com.agrojem.api.crm.PedidoDtos.PedidoRegistrado;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Público (permitAll no SegurancaConfig): carrinho do site. Corpo limitado pelo LimiteCorpo. */
@RestController
public class PedidoController {
    private final PedidoService servico;
    private final Limitador limitador;

    PedidoController(PedidoService servico, Limitador limitador) {
        this.servico = servico;
        this.limitador = limitador;
    }

    @PostMapping("/v1/orcamentos")
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoRegistrado registrar(@Valid @RequestBody PedidoForm form, HttpServletRequest req) {
        return servico.registrar(form, limitador.ip(req));
    }
}
