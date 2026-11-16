-- Campanhas de WhatsApp: disparo em massa só para quem aceitou promoções (LGPD), espaçado (anti-ban).
-- Um destinatário por cliente por campanha; enviada_em nulo = ainda na fila.
CREATE TABLE campanha (
  id              BIGSERIAL PRIMARY KEY,
  titulo          VARCHAR(120) NOT NULL,
  texto           TEXT         NOT NULL,
  status          VARCHAR(12)  NOT NULL CHECK (status IN ('RASCUNHO', 'ENVIANDO', 'CONCLUIDA')),
  total           INT          NOT NULL DEFAULT 0,
  enviados        INT          NOT NULL DEFAULT 0,
  proximo_envio_em TIMESTAMPTZ,
  criada_em       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE campanha_destinatario (
  id          BIGSERIAL PRIMARY KEY,
  campanha_id BIGINT      NOT NULL REFERENCES campanha (id),
  cliente_id  BIGINT      NOT NULL REFERENCES cliente (id),
  enviada_em  TIMESTAMPTZ,
  erro        VARCHAR(200),
  UNIQUE (campanha_id, cliente_id)
);

CREATE INDEX ix_destinatario_pendente ON campanha_destinatario (campanha_id) WHERE enviada_em IS NULL;
CREATE INDEX ix_destinatario_enviada ON campanha_destinatario (enviada_em);
