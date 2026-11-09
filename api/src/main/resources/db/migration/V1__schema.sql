-- Schema inicial. Campos ricos do produto (vitrine, vídeo, specs) ficam em JSONB, no mesmo formato do tipo Produto do site.

CREATE TABLE categoria (
  slug          VARCHAR(60) PRIMARY KEY,
  nome          VARCHAR(80)  NOT NULL,
  descricao     VARCHAR(300) NOT NULL,
  ordem         INT          NOT NULL DEFAULT 0,
  protegida     BOOLEAN      NOT NULL DEFAULT false, -- usada por rotas fixas do site (/drones, /irrigacao): não pode ser apagada
  atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE produto (
  id             BIGSERIAL PRIMARY KEY,
  slug           VARCHAR(120) NOT NULL UNIQUE,
  nome           VARCHAR(120) NOT NULL,
  categoria_slug VARCHAR(60)  NOT NULL REFERENCES categoria (slug) ON UPDATE CASCADE,
  divisao        VARCHAR(20)  NOT NULL CHECK (divisao IN ('agrojem', 'multigraos')),
  marca          VARCHAR(80)  NOT NULL,
  resumo         VARCHAR(400) NOT NULL,
  descricao      TEXT         NOT NULL,
  destaques      JSONB        NOT NULL DEFAULT '[]',
  especificacoes JSONB,
  credito        JSONB,
  hero_imagem    VARCHAR(500),
  video          JSONB,
  vitrine        JSONB,
  icone          VARCHAR(30)  NOT NULL,
  selo           VARCHAR(40),
  meta_titulo    VARCHAR(70),
  meta_descricao VARCHAR(170),
  ativo          BOOLEAN      NOT NULL DEFAULT true,
  destaque       BOOLEAN      NOT NULL DEFAULT false,
  ordem          INT          NOT NULL DEFAULT 0,
  criado_em      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  atualizado_em  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_produto_categoria ON produto (categoria_slug);

CREATE TABLE produto_foto (
  produto_id BIGINT       NOT NULL REFERENCES produto (id) ON DELETE CASCADE,
  ordem      INT          NOT NULL,
  url        VARCHAR(500) NOT NULL,
  alt        VARCHAR(200) NOT NULL,
  PRIMARY KEY (produto_id, ordem)
);

CREATE TABLE promocao (
  id            BIGSERIAL PRIMARY KEY,
  slug          VARCHAR(120) NOT NULL UNIQUE,
  titulo        VARCHAR(120) NOT NULL,
  descricao     VARCHAR(1000) NOT NULL,
  banner        VARCHAR(500),
  condicao      VARCHAR(200) NOT NULL,
  inicio        DATE         NOT NULL,
  fim           DATE         NOT NULL,
  ativa         BOOLEAN      NOT NULL DEFAULT true,
  criado_em     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CHECK (fim >= inicio)
);

CREATE TABLE promocao_produto (
  promocao_id BIGINT NOT NULL REFERENCES promocao (id) ON DELETE CASCADE,
  produto_id  BIGINT NOT NULL REFERENCES produto (id) ON DELETE CASCADE,
  PRIMARY KEY (promocao_id, produto_id)
);

-- Uma linha só (id = 1): configurações da loja editáveis no painel.
CREATE TABLE loja (
  id                SMALLINT PRIMARY KEY CHECK (id = 1),
  whatsapp          VARCHAR(20)  NOT NULL,
  telefone_exibicao VARCHAR(30)  NOT NULL,
  rua               VARCHAR(150) NOT NULL,
  bairro            VARCHAR(80)  NOT NULL,
  cidade            VARCHAR(80)  NOT NULL,
  uf                VARCHAR(2)   NOT NULL,
  cep               VARCHAR(10)  NOT NULL,
  latitude          DOUBLE PRECISION NOT NULL,
  longitude         DOUBLE PRECISION NOT NULL,
  horario           JSONB        NOT NULL,
  regiao_atendida   JSONB        NOT NULL,
  instagram         JSONB        NOT NULL,
  atualizado_em     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE usuario (
  id         BIGSERIAL PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  email      VARCHAR(160) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  perfil     VARCHAR(10)  NOT NULL CHECK (perfil IN ('ADMIN', 'EDITOR')),
  ativo      BOOLEAN      NOT NULL DEFAULT true,
  criado_em  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Cliques no WhatsApp, sem nenhum dado pessoal (nem IP, nem hash de IP).
CREATE TABLE evento_clique (
  id           BIGSERIAL PRIMARY KEY,
  ocorrido_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  origem       VARCHAR(20) NOT NULL,
  setor        VARCHAR(20),
  produtos     JSONB       NOT NULL DEFAULT '[]' -- slugs (o orçamento manda vários num clique só)
);
CREATE INDEX ix_evento_clique_data ON evento_clique (ocorrido_em);
