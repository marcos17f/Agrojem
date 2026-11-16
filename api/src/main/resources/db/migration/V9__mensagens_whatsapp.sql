-- Mensagens & Chat: histórico de WhatsApp por cliente (entrada = recebida do cliente, saída = enviada pela loja).
-- Um cliente por número (igual ao resto do CRM). wa_id = id da mensagem na Evolution, para não duplicar no webhook.
CREATE TABLE mensagem_whatsapp (
  id         BIGSERIAL PRIMARY KEY,
  cliente_id BIGINT       NOT NULL REFERENCES cliente (id),
  entrada    BOOLEAN      NOT NULL,
  texto      TEXT         NOT NULL,
  wa_id      VARCHAR(128) UNIQUE,
  lida       BOOLEAN      NOT NULL DEFAULT FALSE,
  criada_em  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_mensagem_cliente ON mensagem_whatsapp (cliente_id, criada_em);
