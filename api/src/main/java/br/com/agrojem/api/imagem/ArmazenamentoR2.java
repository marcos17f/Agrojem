package br.com.agrojem.api.imagem;

import br.com.agrojem.api.comum.AppProps;
import jakarta.annotation.PreDestroy;
import java.net.URI;
import java.util.concurrent.locks.ReentrantLock;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/**
 * Produção: Cloudflare R2 (API compatível com S3). A URL pública vem de IMAGENS_URL_PUBLICA (domínio do bucket).
 * O S3Client é criado sob demanda no primeiro upload para não pesar no cold start da API.
 */
@Component
@ConditionalOnProperty(name = "app.imagens.armazenamento", havingValue = "r2")
class ArmazenamentoR2 implements ArmazenamentoImagens {
    private final AppProps.R2 r2;
    private final String bucket;
    private final ReentrantLock trava = new ReentrantLock();
    private volatile S3Client s3;

    ArmazenamentoR2(AppProps props) {
        this.r2 = props.imagens().r2();
        this.bucket = r2.bucket();
    }

    private S3Client cliente() {
        S3Client atual = s3;
        if (atual != null) return atual;
        trava.lock();
        try {
            if (s3 == null) {
                s3 = S3Client.builder()
                        .endpointOverride(URI.create(r2.endpoint()))
                        .region(Region.of("auto"))
                        .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(r2.accessKey(), r2.secretKey())))
                        .forcePathStyle(true)
                        .build();
            }
            return s3;
        } finally {
            trava.unlock();
        }
    }

    @Override
    public void salvar(String caminho, byte[] conteudo, String contentType) {
        cliente().putObject(PutObjectRequest.builder().bucket(bucket).key(caminho).contentType(contentType)
                        .cacheControl("public, max-age=31536000, immutable").build(),
                RequestBody.fromBytes(conteudo));
    }

    @PreDestroy
    void fechar() {
        S3Client atual = s3;
        if (atual != null) atual.close();
    }
}
