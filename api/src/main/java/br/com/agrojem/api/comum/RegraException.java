package br.com.agrojem.api.comum;

import org.springframework.http.HttpStatus;

/** Erro de regra de negócio com status HTTP e mensagem em português para o usuário. */
public class RegraException extends RuntimeException {
    private final HttpStatus status;

    public RegraException(HttpStatus status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
