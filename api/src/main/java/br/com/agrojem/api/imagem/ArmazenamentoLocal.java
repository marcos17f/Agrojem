package br.com.agrojem.api.imagem;

import br.com.agrojem.api.comum.AppProps;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Desenvolvimento: grava em IMAGENS_PASTA e serve em /imagens/** pela própria API. */
@Configuration
@ConditionalOnProperty(name = "app.imagens.armazenamento", havingValue = "local", matchIfMissing = true)
class ArmazenamentoLocal implements ArmazenamentoImagens, WebMvcConfigurer {
    private final Path pasta;

    ArmazenamentoLocal(AppProps props) {
        this.pasta = Path.of(props.imagens().pastaLocal()).toAbsolutePath().normalize();
    }

    @Override
    public void salvar(String caminho, byte[] conteudo, String contentType) {
        Path destino = pasta.resolve(caminho).normalize();
        if (!destino.startsWith(pasta)) throw new IllegalArgumentException("Caminho inválido.");
        try {
            Files.createDirectories(destino.getParent());
            Files.write(destino, conteudo);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registro) {
        registro.addResourceHandler("/imagens/**").addResourceLocations(pasta.toUri().toString());
    }
}
