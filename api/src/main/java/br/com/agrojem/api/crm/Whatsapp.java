package br.com.agrojem.api.crm;

/** Um cliente por número: todo WhatsApp é guardado como 55 + DDD + número, só dígitos. */
public final class Whatsapp {
    private Whatsapp() {}

    /**
     * "(86) 98164-0402", "86981640402", "+55 86 98164-0402" e "5586981640402" viram "5586981640402".
     * Com 10 ou 11 dígitos é número nacional (DDD + número); com 12 ou 13 começando em 55 já tem o DDI.
     * Qualquer outra coisa volta null (número inválido).
     */
    public static String normalizar(String texto) {
        if (texto == null) return null;
        String d = texto.replaceAll("\\D", "");
        if (d.length() == 10 || d.length() == 11) d = "55" + d;
        // DDD 00 é aceito de propósito: é o dos telefones fictícios de teste, "(00) 90000-000N"
        if ((d.length() == 12 || d.length() == 13) && d.startsWith("55")) return d;
        return null;
    }
}
