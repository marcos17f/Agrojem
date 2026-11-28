package br.com.agrojem.api.comum;

import java.text.Normalizer;
import java.util.Locale;

public final class Slugs {
    private Slugs() {}

    /** "Aspersor Senninger 3/4" vira "aspersor-senninger-3-4". */
    public static String de(String texto) {
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }

    /** Gera slug já respeitando o limite da coluna (sem deixar hífen solto no fim). */
    public static String de(String texto, int tamanhoMaximo) {
        String s = de(texto);
        if (s.length() <= tamanhoMaximo) return s;
        return s.substring(0, tamanhoMaximo).replaceAll("-+$", "");
    }
}
