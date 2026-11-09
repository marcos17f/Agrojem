package br.com.agrojem.api.imagem;

import br.com.agrojem.api.comum.AppProps;
import java.net.URI;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/** Produção: Cloudflare R2 (API compatível com S3). A URL pública vem de IMAGENS_URL_PUBLICA (domínio do bucket). */
@Component
@ConditionalOnProperty(name = "app.imagens.armazenamento", havingValue = "r2")
class ArmazenamentoR2 implements ArmazenamentoImagens {
    private final S3Client s3;
    private final String bucket;

    ArmazenamentoR2(AppProps props) {
        AppProps.R2 r2 = props.imagens().r2();
        this.bucket = r2.bucket();
        this.s3 = S3Client.builder()
                .endpointOverride(URI.create(r2.endpoint()))
                .region(Region.of("auto"))
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(r2.accessKey(), r2.secretKey())))
                .forcePathStyle(true)
                .build();
    }

    @Override
    public void salvar(String caminho, byte[] conteudo, String contentType) {
        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(caminho).contentType(contentType)
                        .cacheControl("public, max-age=31536000, immutable").build(),
                RequestBody.fromBytes(conteudo));
    }
}
