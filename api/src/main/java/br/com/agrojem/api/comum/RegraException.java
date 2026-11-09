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

    public static final String EDITADO_POR_OUTRO = "Outra pessoa salvou este registro enquanto você editava. Recarregue a página para ver a versão atual e refaça a alteração.";

    /** Trava otimista: o painel manda a versão que abriu; se o registro mudou desde então, recusa (409). */
    public static void conferirVersao(Long enviada, long atual) {
        if (enviada != null && enviada != atual) throw new RegraException(HttpStatus.CONFLICT, EDITADO_POR_OUTRO);
    }
}
