package br.com.agrojem.api.comum;

import java.util.List;

/** Publicado depois de qualquer alteração: o site revalida as páginas dessas tags (produtos, promocoes, loja). */
public record ConteudoAlterado(List<String> tags) {
    public static ConteudoAlterado de(String... tags) {
        return new ConteudoAlterado(List.of(tags));
    }
}
