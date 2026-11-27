package br.com.agrojem.api.comum;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class LimitadorTest {
    private static final String SEGREDO = "segredo-do-proxy-so-para-teste-0123456789";
    private final Limitador limitador = new Limitador(new AppProps(
            "http://localhost:3000", SEGREDO, List.of(), "x".repeat(32), 8, "ip-segredo-so-para-teste", null, null));

    private static MockHttpServletRequest pedido(String ipReal, String segredo) {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.1"); // IP do proxy
        if (ipReal != null) req.addHeader("x-ip-cliente", ipReal);
        if (segredo != null) req.addHeader("x-proxy-segredo", segredo);
        return req;
    }

    @Test
    void usaOIpDoSiteQuandoOSegredoConfere() {
        assertThat(limitador.ip(pedido("200.1.2.3", SEGREDO))).isEqualTo("200.1.2.3");
    }

    @Test
    void ignoraOIpInformadoSemSegredoOuComSegredoErrado() {
        assertThat(limitador.ip(pedido("200.1.2.3", null))).isEqualTo("10.0.0.1");
        assertThat(limitador.ip(pedido("200.1.2.3", "errado"))).isEqualTo("10.0.0.1");
    }

    @Test
    void semCabecalhosUsaOIpDaConexao() {
        assertThat(limitador.ip(pedido(null, null))).isEqualTo("10.0.0.1");
        assertThat(limitador.ip(pedido(" ", SEGREDO))).isEqualTo("10.0.0.1");
    }
}
