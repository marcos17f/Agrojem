package br.com.agrojem.api.crm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.agrojem.api.comum.RegraException;
import java.util.EnumSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class FunilTest {
    private static final Set<String> PERMITIDAS = Set.of(
            "NOVO>EM_ATENDIMENTO", "NOVO>PERDIDO",
            "EM_ATENDIMENTO>PROPOSTA_ENVIADA", "EM_ATENDIMENTO>PERDIDO",
            "PROPOSTA_ENVIADA>NEGOCIACAO", "PROPOSTA_ENVIADA>GANHO", "PROPOSTA_ENVIADA>PERDIDO",
            "NEGOCIACAO>GANHO", "NEGOCIACAO>PERDIDO");

    @Test
    void todasAsCombinacoes() {
        for (StatusOrcamento de : StatusOrcamento.values()) {
            for (StatusOrcamento para : StatusOrcamento.values()) {
                if (PERMITIDAS.contains(de + ">" + para)) {
                    Funil.exigir(de, para);
                } else {
                    assertThatThrownBy(() -> Funil.exigir(de, para)).isInstanceOf(RegraException.class)
                            .hasMessageStartingWith("Transição não permitida");
                }
            }
        }
    }

    @Test
    void voltarUmaEtapa() {
        assertThat(Funil.anterior(StatusOrcamento.EM_ATENDIMENTO)).isEqualTo(StatusOrcamento.NOVO);
        assertThat(Funil.anterior(StatusOrcamento.PROPOSTA_ENVIADA)).isEqualTo(StatusOrcamento.EM_ATENDIMENTO);
        assertThat(Funil.anterior(StatusOrcamento.NEGOCIACAO)).isEqualTo(StatusOrcamento.PROPOSTA_ENVIADA);
        for (StatusOrcamento s : EnumSet.of(StatusOrcamento.NOVO, StatusOrcamento.GANHO, StatusOrcamento.PERDIDO)) {
            assertThatThrownBy(() -> Funil.anterior(s)).isInstanceOf(RegraException.class);
        }
    }
}
