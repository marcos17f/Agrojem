package br.com.agrojem.api.comum;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configurações da aplicação (bloco "app" do application.yml). */
@ConfigurationProperties("app")
public record AppProps(
        String siteUrl,
        String revalidateSecret,
        List<String> corsOrigens,
        String jwtSegredo,
        int jwtHoras,
        String ipSegredo,
        AdminInicial adminInicial,
        Imagens imagens) {

    public record AdminInicial(String email, String senha) {}

    public record Imagens(String armazenamento, String pastaLocal, String urlPublica, R2 r2) {}

    public record R2(String endpoint, String bucket, String accessKey, String secretKey) {}
}
