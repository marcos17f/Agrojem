package br.com.agrojem.api.crm;

/** Colunas do funil, nesta ordem. GANHO e PERDIDO são fechados. */
public enum StatusOrcamento {
    NOVO, EM_ATENDIMENTO, PROPOSTA_ENVIADA, NEGOCIACAO, GANHO, PERDIDO;

    public boolean aberto() {
        return this != GANHO && this != PERDIDO;
    }
}
