-- CRM fase 1: clientes, orçamentos (funil), vendedores por frente e configuração do CRM.
-- Nada aqui é apagado pela aplicação: cliente e orçamento são arquivados. Seed sempre pelo slug, nunca por id.

-- Frente (marca) de cada categoria: decide em qual fila de vendedores o orçamento cai.
ALTER TABLE categoria ADD COLUMN frente VARCHAR(12) NOT NULL DEFAULT 'GURGUEIA'
  CHECK (frente IN ('GURGUEIA', 'DRONES', 'IRRIGACAO'));
UPDATE categoria SET frente = 'DRONES' WHERE slug IN ('drones', 'drones-profissionais', 'pecas-drone', 'geradores', 'softwares');
UPDATE categoria SET frente = 'IRRIGACAO' WHERE slug = 'irrigacao';
ALTER TABLE categoria ALTER COLUMN frente DROP DEFAULT; -- categoria nova escolhe a frente no painel

-- Perfil VENDEDOR, ligado às frentes que atende.
ALTER TABLE usuario DROP CONSTRAINT usuario_perfil_check;
ALTER TABLE usuario ADD CONSTRAINT usuario_perfil_check CHECK (perfil IN ('ADMIN', 'EDITOR', 'VENDEDOR'));
CREATE TABLE usuario_frente (
  usuario_id BIGINT      NOT NULL REFERENCES usuario (id),
  frente     VARCHAR(12) NOT NULL CHECK (frente IN ('GURGUEIA', 'DRONES', 'IRRIGACAO')),
  PRIMARY KEY (usuario_id, frente)
);

-- Linha única (id = 1) com os prazos do funil. O horário da loja (tabela loja) é texto livre para o site;
-- aqui fica o expediente estruturado, usado para contar "horas úteis".
CREATE TABLE configuracao_crm (
  id                     SMALLINT PRIMARY KEY CHECK (id = 1),
  validade_proposta_dias INT   NOT NULL CHECK (validade_proposta_dias BETWEEN 1 AND 90),
  esfriando_horas        INT   NOT NULL CHECK (esfriando_horas BETWEEN 1 AND 72),
  sem_resposta_dias      INT   NOT NULL CHECK (sem_resposta_dias BETWEEN 1 AND 60),
  retencao_meses         INT   NOT NULL CHECK (retencao_meses BETWEEN 3 AND 60),
  expediente             JSONB NOT NULL, -- [{"dia":1,"inicio":"07:30","fim":"18:00"}, ...] (1 = segunda ... 7 = domingo)
  versao                 BIGINT NOT NULL DEFAULT 0,
  atualizado_em          TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO configuracao_crm (id, validade_proposta_dias, esfriando_horas, sem_resposta_dias, retencao_meses, expediente)
VALUES (1, 7, 2, 3, 12, '[{"dia":1,"inicio":"07:30","fim":"18:00"},{"dia":2,"inicio":"07:30","fim":"18:00"},{"dia":3,"inicio":"07:30","fim":"18:00"},{"dia":4,"inicio":"07:30","fim":"18:00"},{"dia":5,"inicio":"07:30","fim":"18:00"},{"dia":6,"inicio":"07:30","fim":"12:00"}]');

-- Cliente (produtor ou empresa). Um por WhatsApp. Sem CPF/CNPJ nesta fase (minimização, LGPD).
CREATE TABLE cliente (
  id                  BIGSERIAL PRIMARY KEY,
  nome                VARCHAR(120) NOT NULL,
  whatsapp            VARCHAR(13)  NOT NULL UNIQUE CHECK (whatsapp ~ '^55[0-9]{10,11}$'),
  cidade              VARCHAR(80)  NOT NULL,
  uf                  VARCHAR(2)   CHECK (uf ~ '^[A-Z]{2}$'),
  fazendas            VARCHAR(300),
  culturas            JSONB        NOT NULL DEFAULT '[]',
  area_ha             NUMERIC(10,1) CHECK (area_ha >= 0),
  origem              VARCHAR(12)  NOT NULL CHECK (origem IN ('SITE', 'WHATSAPP', 'TELEFONE', 'BALCAO', 'VISITA', 'INDICACAO')),
  vendedor_id         BIGINT       REFERENCES usuario (id),
  aceita_promocoes    BOOLEAN      NOT NULL DEFAULT false,
  consentimento_em    TIMESTAMPTZ,
  consentimento_canal VARCHAR(20),
  arquivado           BOOLEAN      NOT NULL DEFAULT false,
  anonimizado_em      TIMESTAMPTZ,
  versao              BIGINT       NOT NULL DEFAULT 0,
  criado_em           TIMESTAMPTZ  NOT NULL DEFAULT now(),
  atualizado_em       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CHECK (NOT aceita_promocoes OR (consentimento_em IS NOT NULL AND consentimento_canal IS NOT NULL))
);
CREATE INDEX ix_cliente_vendedor ON cliente (vendedor_id);

CREATE TABLE carteira_transferencia (
  id          BIGSERIAL PRIMARY KEY,
  cliente_id  BIGINT      NOT NULL REFERENCES cliente (id),
  de_id       BIGINT      REFERENCES usuario (id),
  para_id     BIGINT      REFERENCES usuario (id),
  usuario_id  BIGINT      NOT NULL REFERENCES usuario (id),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_carteira_transferencia_cliente ON carteira_transferencia (cliente_id);

-- Envio do carrinho pelo site: o id é o "Pedido nº" mostrado ao cliente; gera um orçamento por frente.
CREATE TABLE pedido_site (
  id         BIGSERIAL PRIMARY KEY,
  cliente_id BIGINT      NOT NULL REFERENCES cliente (id),
  assinatura VARCHAR(64) NOT NULL, -- hash dos itens: o mesmo carrinho reenviado em seguida não duplica
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_pedido_site_cliente ON pedido_site (cliente_id, criado_em);

CREATE TABLE orcamento (
  id                     BIGSERIAL PRIMARY KEY,
  pedido_id              BIGINT       REFERENCES pedido_site (id),
  cliente_id             BIGINT       NOT NULL REFERENCES cliente (id),
  frente                 VARCHAR(12)  NOT NULL CHECK (frente IN ('GURGUEIA', 'DRONES', 'IRRIGACAO')),
  origem                 VARCHAR(12)  NOT NULL CHECK (origem IN ('SITE', 'WHATSAPP', 'TELEFONE', 'BALCAO', 'VISITA', 'INDICACAO')),
  status                 VARCHAR(20)  NOT NULL CHECK (status IN ('NOVO', 'EM_ATENDIMENTO', 'PROPOSTA_ENVIADA', 'NEGOCIACAO', 'GANHO', 'PERDIDO')),
  status_desde           TIMESTAMPTZ  NOT NULL DEFAULT now(),
  status_antes_de_fechar VARCHAR(20), -- para onde volta ao reabrir GANHO/PERDIDO
  vendedor_id            BIGINT       REFERENCES usuario (id),
  primeira_resposta_em   TIMESTAMPTZ,
  observacao             VARCHAR(1000),
  valor_proposta         NUMERIC(14,2) CHECK (valor_proposta > 0),
  validade_proposta      DATE,
  proposta_em            TIMESTAMPTZ,
  valor_final            NUMERIC(14,2) CHECK (valor_final > 0),
  forma_pagamento        VARCHAR(15)  CHECK (forma_pagamento IN ('PIX', 'BOLETO', 'CARTAO', 'FINANCIAMENTO', 'BARTER', 'OUTRO')),
  entrega_prevista       DATE,
  fechado_em             TIMESTAMPTZ,
  motivo_perda           VARCHAR(15)  CHECK (motivo_perda IN ('PRECO', 'PRAZO', 'CONCORRENTE', 'SEM_RESPOSTA', 'SEM_CREDITO', 'DESISTIU', 'OUTRO')),
  motivo_perda_texto     VARCHAR(300),
  arquivado              BOOLEAN      NOT NULL DEFAULT false,
  versao                 BIGINT       NOT NULL DEFAULT 0,
  criado_em              TIMESTAMPTZ  NOT NULL DEFAULT now(),
  atualizado_em          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  -- última barreira das regras do funil (a API recusa antes, com mensagem)
  CHECK (status IN ('NOVO', 'PERDIDO') OR vendedor_id IS NOT NULL),
  CHECK (status NOT IN ('PROPOSTA_ENVIADA', 'NEGOCIACAO') OR (valor_proposta IS NOT NULL AND validade_proposta IS NOT NULL)),
  CHECK (status <> 'GANHO' OR (valor_final IS NOT NULL AND forma_pagamento IS NOT NULL AND entrega_prevista IS NOT NULL)),
  CHECK (status <> 'PERDIDO' OR motivo_perda IS NOT NULL),
  CHECK (motivo_perda IS DISTINCT FROM 'OUTRO' OR motivo_perda_texto IS NOT NULL)
);
CREATE INDEX ix_orcamento_status ON orcamento (status, frente);
CREATE INDEX ix_orcamento_cliente ON orcamento (cliente_id);
CREATE INDEX ix_orcamento_vendedor ON orcamento (vendedor_id);

-- Itens com o nome do produto na época do pedido (o catálogo não tem preço; o valor nasce na proposta).
CREATE TABLE orcamento_item (
  orcamento_id BIGINT       NOT NULL REFERENCES orcamento (id),
  ordem        INT          NOT NULL,
  produto_slug VARCHAR(120), -- null = item avulso lançado no painel
  produto_nome VARCHAR(120) NOT NULL,
  quantidade   INT          NOT NULL CHECK (quantidade BETWEEN 1 AND 9999),
  PRIMARY KEY (orcamento_id, ordem)
);

-- Histórico: status, valores, responsável, reabertura (quem, quando, de -> para).
CREATE TABLE orcamento_evento (
  id           BIGSERIAL PRIMARY KEY,
  orcamento_id BIGINT       NOT NULL REFERENCES orcamento (id),
  usuario_id   BIGINT       REFERENCES usuario (id), -- null = sistema ou site
  tipo         VARCHAR(15)  NOT NULL CHECK (tipo IN ('CRIADO', 'STATUS', 'VALOR', 'RESPONSAVEL', 'ITENS', 'REABERTO')),
  de           VARCHAR(40),
  para         VARCHAR(40),
  valor        NUMERIC(14,2),
  observacao   VARCHAR(300),
  criado_em    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_orcamento_evento_orcamento ON orcamento_evento (orcamento_id, id);
