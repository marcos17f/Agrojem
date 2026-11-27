package br.com.agrojem.api.imagem;

import static org.assertj.core.api.Assertions.assertThat;

import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import java.awt.Color;
import org.junit.jupiter.api.Test;

/** O limite de pixels do WebP é lido do cabeçalho, sem decodificar a imagem (que é o que estoura a memória). */
class ImagemControllerTest {
    private static byte[] webp(int largura, int altura, WebpWriter escritor) throws Exception {
        return ImmutableImage.filled(largura, altura, Color.RED).bytes(escritor);
    }

    @Test
    void leAsDimensoesDeWebpComPerdasESemPerdas() throws Exception {
        assertThat(ImagemController.dimensoesWebp(webp(123, 45, WebpWriter.DEFAULT))).containsExactly(123, 45);
        assertThat(ImagemController.dimensoesWebp(webp(321, 77, WebpWriter.DEFAULT.withLossless()))).containsExactly(321, 77);
    }

    @Test
    void leAsDimensoesDoWebpEstendidoVP8X() {
        byte[] b = new byte[30];
        System.arraycopy("RIFF".getBytes(), 0, b, 0, 4);
        System.arraycopy("WEBP".getBytes(), 0, b, 8, 4);
        System.arraycopy("VP8X".getBytes(), 0, b, 12, 4);
        // largura 16384 e altura 16384 (valor guardado = tamanho - 1 = 16383 = 0x003FFF, 24 bits little-endian)
        b[24] = (byte) 0xFF; b[25] = 0x3F; b[26] = 0x00;
        b[27] = (byte) 0xFF; b[28] = 0x3F; b[29] = 0x00;

        long[] d = ImagemController.dimensoesWebp(b);

        assertThat(d).containsExactly(16384, 16384);
        assertThat(d[0] * d[1]).isGreaterThan(25_000_000L); // 268 MP: é isso que a API precisa recusar antes de decodificar
    }

    @Test
    void formatoDesconhecidoOuCurtoDemaisVoltaNull() {
        assertThat(ImagemController.dimensoesWebp(new byte[10])).isNull();
        assertThat(ImagemController.dimensoesWebp(new byte[40])).isNull();
    }
}
