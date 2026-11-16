-- Financeiro: despesas lançadas na mão. A receita vem das vendas ganhas (orçamento), não precisa de tabela.
CREATE TABLE lancamento (
  id        BIGSERIAL PRIMARY KEY,
  descricao VARCHAR(160)  NOT NULL,
  valor     NUMERIC(14,2) NOT NULL CHECK (valor > 0),
  tipo      VARCHAR(10)   NOT NULL CHECK (tipo IN ('FIXA', 'VARIAVEL')),
  data      DATE          NOT NULL,
  criada_em TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX ix_lancamento_data ON lancamento (data);
