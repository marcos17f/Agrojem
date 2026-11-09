package br.com.agrojem.api.imagem;

import br.com.agrojem.api.comum.AppProps;
import br.com.agrojem.api.comum.RegraException;
import com.sksamuel.scrimage.ImmutableImage;
import com.sksamuel.scrimage.webp.WebpWriter;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Upload de foto: confere o tipo REAL pelos primeiros bytes (não confia na extensão nem no Content-Type),
 * converte para WebP e gera as larguras 640/1080/1920 — o mesmo padrão "_w{largura}" do scripts/imagens.mjs do site.
 */
@RestController
public class ImagemController {
    public record ImagemDto(String url) {}

    static final List<Integer> LARGURAS = List.of(640, 1080, 1920);
    private static final int LARGURA_MAXIMA = 2400;
    private static final long PIXELS_MAXIMOS = 40_000_000L; // evita "bomba" de descompressão (ex.: PNG minúsculo de 50.000 x 50.000)

    private final ArmazenamentoImagens armazenamento;
    private final String urlPublica;

    ImagemController(ArmazenamentoImagens armazenamento, AppProps props) {
        this.armazenamento = armazenamento;
        this.urlPublica = props.imagens().urlPublica().replaceAll("/$", "");
    }

    @PostMapping("/v1/admin/imagens")
    @ResponseStatus(HttpStatus.CREATED)
    public ImagemDto enviar(@RequestParam("arquivo") MultipartFile arquivo) throws IOException {
        byte[] bytes = arquivo.getBytes();
        String tipo = tipoReal(bytes);
        if (tipo == null) throw new RegraException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Envie uma foto JPG, PNG ou WebP.");
        if (!tipo.equals("webp")) conferirDimensoes(bytes);

        ImmutableImage original;
        try {
            original = ImmutableImage.loader().fromBytes(bytes);
        } catch (IOException | RuntimeException e) {
            throw new RegraException(HttpStatus.BAD_REQUEST, "Não foi possível ler a foto. O arquivo pode estar corrompido.");
        }
        if ((long) original.width * original.height > PIXELS_MAXIMOS) throw new RegraException(HttpStatus.BAD_REQUEST, "A foto tem resolução grande demais.");

        String nome = UUID.randomUUID() + ".webp";
        WebpWriter webp = WebpWriter.DEFAULT.withQ(78);
        armazenamento.salvar("uploads/" + nome, reduzir(original, LARGURA_MAXIMA).bytes(webp), "image/webp");
        for (int largura : LARGURAS) {
            armazenamento.salvar("uploads/_w" + largura + "/" + nome, reduzir(original, largura).bytes(webp), "image/webp");
        }
        return new ImagemDto(urlPublica + "/uploads/" + nome);
    }

    /** Nunca amplia: se a foto é menor que a largura pedida, fica no tamanho original. */
    private static ImmutableImage reduzir(ImmutableImage img, int largura) {
        return img.width > largura ? img.scaleToWidth(largura) : img;
    }

    /** jpeg | png | webp pelos "magic bytes"; qualquer outra coisa (SVG, GIF, PDF, executável...) volta null. */
    static String tipoReal(byte[] b) {
        if (b.length < 12) return null;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "jpeg";
        if (Arrays.equals(Arrays.copyOf(b, 8), new byte[] {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'})) return "png";
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "webp";
        return null;
    }

    /** Lê só o cabeçalho (largura x altura) antes de decodificar a imagem inteira. */
    private static void conferirDimensoes(byte[] bytes) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<ImageReader> leitores = ImageIO.getImageReaders(in);
            if (!leitores.hasNext()) throw new RegraException(HttpStatus.BAD_REQUEST, "Não foi possível ler a foto.");
            ImageReader leitor = leitores.next();
            try {
                leitor.setInput(in);
                if ((long) leitor.getWidth(0) * leitor.getHeight(0) > PIXELS_MAXIMOS) {
                    throw new RegraException(HttpStatus.BAD_REQUEST, "A foto tem resolução grande demais.");
                }
            } finally {
                leitor.dispose();
            }
        }
    }
}
