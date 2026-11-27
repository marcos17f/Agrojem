package br.com.agrojem.api.comum;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import org.junit.jupiter.api.Test;

/** A API não pode subir com os segredos de exemplo fora do localhost, nem com um SITE_URL digitado errado. */
class AppPropsTest {
    private static final String DEV = "dev-segredo-com-pelo-menos-32-caracteres!!";
    private static final String FORTE = "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8";

    private static AppProps com(String siteUrl, String segredo) {
        return new AppProps(siteUrl, segredo, List.of(), segredo, 8, segredo, null, null);
    }

    @Test
    void localhostAceitaSegredoDeExemplo() {
        assertThat(com("http://localhost:3000", DEV)).isNotNull();
    }

    @Test
    void httpsRecusaSegredoDeExemplo() {
        assertThatThrownBy(() -> com("https://agrojem.vercel.app", DEV)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void siteUrlComHttpOuVazioTambemRecusaSegredoDeExemplo() {
        assertThatThrownBy(() -> com("http://agrojem.com.br", DEV)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> com("", DEV)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> com(null, DEV)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void producaoComSegredosProprios() {
        assertThat(com("https://agrojem.vercel.app", FORTE)).isNotNull();
    }
}
