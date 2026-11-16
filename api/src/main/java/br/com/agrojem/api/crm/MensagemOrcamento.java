package br.com.agrojem.api.crm;

import br.com.agrojem.api.crm.Orcamento.Item;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/** Texto humanizado da proposta e o "digitando…" proporcional ao tamanho. Sem Spring: testável sozinho. */
final class MensagemOrcamento {
    private static final Locale BR = Locale.of("pt", "BR");
    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private MensagemOrcamento() {}

    /** "Bom dia" até 11h59, "Boa tarde" até 17h59, "Boa noite" depois. */
    static String saudacao(LocalTime hora) {
        int h = hora.getHour();
        return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    }

    /** ~40 ms por caractere, limitado entre 1,5 e 8 s: parece digitação de gente, sem travar o envio. */
    static int delayDigitando(int tamanhoTexto) {
        return Math.max(1500, Math.min(8000, tamanhoTexto * 40));
    }

    /** Follow-up curto de uma proposta parada: cutuca sem repetir tudo. */
    static String lembrete(String nomeCliente, LocalDate validade, LocalTime hora) {
        return saudacao(hora) + "," + primeiroNome(nomeCliente) + "! Passando para saber se ficou alguma dúvida sobre a proposta da Agrojem & Multigrãos."
                + (validade != null ? " Ela vale até " + DATA.format(validade) + "." : "")
                + " Qualquer coisa, é só me chamar por aqui. 😊";
    }

    private static String primeiroNome(String nome) {
        return nome == null || nome.isBlank() ? "" : " " + nome.trim().split("\\s+")[0];
    }

    static String proposta(String nomeCliente, List<Item> itens, BigDecimal valor, LocalDate validade, LocalTime hora) {
        StringBuilder lista = new StringBuilder();
        for (Item i : itens) lista.append("• ").append(i.quantidade()).append("x ").append(i.produtoNome()).append('\n');
        return saudacao(hora) + "," + primeiroNome(nomeCliente) + "! Aqui é da Agrojem & Multigrãos. 🌱\n\n"
                + "Segue o seu orçamento:\n\n" + lista
                + "\nValor: " + NumberFormat.getCurrencyInstance(BR).format(valor)
                + (validade != null ? "\nVálido até " + DATA.format(validade) : "")
                + "\n\nQualquer dúvida é só me chamar por aqui. 👍";
    }
}
