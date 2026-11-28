package br.com.agrojem.api.comum;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

/** Garante que corpos chunked no webhook respeitam o teto real de bytes e que Slugs nunca estouram o limite. */
class LimiteCorpoTest {

    @Test
    void webhookChunkedAcimaDoLimiteEhRecusadoCom413() throws Exception {
        LimiteCorpo filtro = new LimiteCorpo();
        byte[] gigante = "x".repeat((int) LimiteCorpo.MAXIMO_WEBHOOK + 100).getBytes(StandardCharsets.UTF_8);
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/v1/publico/whatsapp/webhook") {
            @Override
            public long getContentLengthLong() {
                return -1; // simula Transfer-Encoding: chunked
            }
        };
        req.setContent(gigante);
        MockHttpServletResponse res = new MockHttpServletResponse();

        filtro.doFilter(req, res, (r, s) -> r.getInputStream().readAllBytes());

        assertThat(res.getStatus()).isEqualTo(413);
    }

    @Test
    void webhookChunkedDentroDoLimitePassaNormalmente() throws Exception {
        LimiteCorpo filtro = new LimiteCorpo();
        byte[] pequeno = "{\"ok\":true}".getBytes(StandardCharsets.UTF_8);
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/v1/publico/whatsapp/webhook") {
            @Override
            public long getContentLengthLong() {
                return -1;
            }
        };
        req.setContent(pequeno);
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        filtro.doFilter(req, res, (r, s) -> {
            assertThat(r.getInputStream().readAllBytes()).isEqualTo(pequeno);
            chain.doFilter(r, s);
        });

        assertThat(res.getStatus()).isEqualTo(200);
    }

    @Test
    void slugsComLimiteNuncaEstouramNemTerminamComHifen() {
        String s = Slugs.de("Aspersor Senninger " + "a".repeat(100), 60);
        assertThat(s.length()).isLessThanOrEqualTo(60);
        assertThat(s).doesNotEndWith("-");
        assertThat(Slugs.de("!!!", 60)).isEmpty();
        assertThatThrownBy(() -> {
            if (Slugs.de("!!!", 60).isEmpty()) throw new CampoInvalidoException("slug", "informe um endereço válido");
        }).isInstanceOf(CampoInvalidoException.class);
    }
}
