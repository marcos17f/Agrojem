package br.com.agrojem.api.crm;

import static br.com.agrojem.api.crm.StatusOrcamento.EM_ATENDIMENTO;
import static br.com.agrojem.api.crm.StatusOrcamento.GANHO;
import static br.com.agrojem.api.crm.StatusOrcamento.NEGOCIACAO;
import static br.com.agrojem.api.crm.StatusOrcamento.NOVO;
import static br.com.agrojem.api.crm.StatusOrcamento.PERDIDO;
import static br.com.agrojem.api.crm.StatusOrcamento.PROPOSTA_ENVIADA;

import br.com.agrojem.api.comum.RegraException;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;

/**
 * Regras de movimento do funil, num lugar só. Só para a frente, seguindo as colunas; de qualquer status aberto para
 * Perdido; "Fechar venda" também direto da proposta (o cliente aceitou sem negociar). Fora disso: 409.
 */
public final class Funil {
    private static final Map<StatusOrcamento, Set<StatusOrcamento>> PARA_FRENTE = Map.of(
            NOVO, Set.of(EM_ATENDIMENTO, PERDIDO),
            EM_ATENDIMENTO, Set.of(PROPOSTA_ENVIADA, PERDIDO),
            PROPOSTA_ENVIADA, Set.of(NEGOCIACAO, GANHO, PERDIDO),
            NEGOCIACAO, Set.of(GANHO, PERDIDO),
            GANHO, Set.of(),
            PERDIDO, Set.of());

    /** "Voltar uma etapa": a coluna anterior. Novo e os fechados não voltam (fechado só reabre, pelo administrador). */
    private static final Map<StatusOrcamento, StatusOrcamento> ANTERIOR = Map.of(
            EM_ATENDIMENTO, NOVO,
            PROPOSTA_ENVIADA, EM_ATENDIMENTO,
            NEGOCIACAO, PROPOSTA_ENVIADA);

    private Funil() {}

    public static void exigir(StatusOrcamento de, StatusOrcamento para) {
        if (!PARA_FRENTE.get(de).contains(para)) {
            throw new RegraException(HttpStatus.CONFLICT,
                    "Transição não permitida: de \"%s\" para \"%s\".".formatted(rotulo(de), rotulo(para)));
        }
    }

    public static StatusOrcamento anterior(StatusOrcamento de) {
        StatusOrcamento volta = ANTERIOR.get(de);
        if (volta == null) throw new RegraException(HttpStatus.CONFLICT, "\"%s\" não tem etapa anterior.".formatted(rotulo(de)));
        return volta;
    }

    /** Valor e validade só se ajustam com a proposta na mesa. */
    public static void exigirPropostaAberta(StatusOrcamento s) {
        if (s != PROPOSTA_ENVIADA && s != NEGOCIACAO) {
            throw new RegraException(HttpStatus.CONFLICT, "O valor só muda com a proposta enviada ou em negociação.");
        }
    }

    public static String rotulo(StatusOrcamento s) {
        return switch (s) {
            case NOVO -> "Novo";
            case EM_ATENDIMENTO -> "Em atendimento";
            case PROPOSTA_ENVIADA -> "Proposta enviada";
            case NEGOCIACAO -> "Negociação";
            case GANHO -> "Ganho";
            case PERDIDO -> "Perdido";
        };
    }
}
