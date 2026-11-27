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

    /** Fora do localhost (produção, ou um SITE_URL digitado errado) a API não sobe com os segredos de exemplo do application.yml. */
    public AppProps {
        if (siteUrl == null || !siteUrl.startsWith("http://localhost")) {
            for (String s : new String[] {jwtSegredo, revalidateSecret, ipSegredo}) {
                if (s == null || s.length() < 32 || s.startsWith("dev-") || s.startsWith("troque") || s.startsWith("PENDENTE")) {
                    throw new IllegalStateException("Defina JWT_SEGREDO, REVALIDATE_SECRET e IP_SEGREDO com valores próprios (32+ caracteres) em produção.");
                }
            }
        }
    }

    public record AdminInicial(String email, String senha) {}

    public record Imagens(String armazenamento, String pastaLocal, String urlPublica, R2 r2) {}

    public record R2(String endpoint, String bucket, String accessKey, String secretKey) {}
}
