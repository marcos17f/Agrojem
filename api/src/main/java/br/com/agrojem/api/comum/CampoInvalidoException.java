package br.com.agrojem.api.comum;

/** Regra que só o serviço sabe checar, mas que pertence a um campo do formulário: sai como 400 com "campos", igual ao Bean Validation. */
public class CampoInvalidoException extends RuntimeException {
    private final String campo;

    public CampoInvalidoException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String campo() {
        return campo;
    }
}
