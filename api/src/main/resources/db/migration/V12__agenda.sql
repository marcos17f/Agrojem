-- Agenda: compromissos da equipe (visita técnica, entrega, instalação) ligados a um cliente e, se houver, a um orçamento.
CREATE TABLE compromisso (
  id           BIGSERIAL PRIMARY KEY,
  cliente_id   BIGINT       NOT NULL REFERENCES cliente (id),
  orcamento_id BIGINT       REFERENCES orcamento (id),
  vendedor_id  BIGINT       REFERENCES usuario (id),
  tipo         VARCHAR(12)  NOT NULL CHECK (tipo IN ('VISITA', 'ENTREGA', 'INSTALACAO', 'OUTRO')),
  quando       TIMESTAMPTZ  NOT NULL,
  observacao   VARCHAR(500),
  status       VARCHAR(10)  NOT NULL DEFAULT 'AGENDADO' CHECK (status IN ('AGENDADO', 'FEITO', 'CANCELADO')),
  criada_em    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_compromisso_quando ON compromisso (status, quando);
