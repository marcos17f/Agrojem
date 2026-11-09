-- Consistência e segurança para o longo prazo.

-- Trava otimista: duas pessoas editando o mesmo registro -> a segunda recebe 409 em vez de apagar o trabalho da primeira.
ALTER TABLE produto  ADD COLUMN versao BIGINT NOT NULL DEFAULT 0;
ALTER TABLE promocao ADD COLUMN versao BIGINT NOT NULL DEFAULT 0;
ALTER TABLE loja     ADD COLUMN versao BIGINT NOT NULL DEFAULT 0;

-- Tokens emitidos antes deste instante deixam de valer (troca de senha/perfil, desativação).
ALTER TABLE usuario ADD COLUMN sessao_desde TIMESTAMPTZ NOT NULL DEFAULT now();

-- E-mail único sem diferenciar maiúsculas (o código já grava em minúsculas; aqui é a garantia do banco).
CREATE UNIQUE INDEX ux_usuario_email_minusculo ON usuario (lower(email));

-- Todo contato do site cai neste número: o banco recusa formato inválido mesmo fora da API.
ALTER TABLE loja ADD CONSTRAINT ck_loja_whatsapp CHECK (whatsapp ~ '^55[0-9]{10,11}$');

-- Endereços antigos de produto (slug trocado no painel): o site redireciona 308 e o Google não perde a página.
CREATE TABLE produto_slug_antigo (
  slug       VARCHAR(120) PRIMARY KEY,
  produto_id BIGINT NOT NULL REFERENCES produto (id) ON DELETE CASCADE
);
CREATE INDEX ix_produto_slug_antigo_produto ON produto_slug_antigo (produto_id);
