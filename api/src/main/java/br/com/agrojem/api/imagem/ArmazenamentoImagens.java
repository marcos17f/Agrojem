package br.com.agrojem.api.imagem;

/** Onde as fotos ficam: pasta local em desenvolvimento, Cloudflare R2 (S3) em produção. */
public interface ArmazenamentoImagens {
    /** Grava o arquivo em {@code caminho} (ex.: "uploads/_w640/abc.webp"). */
    void salvar(String caminho, byte[] conteudo, String contentType);
}
