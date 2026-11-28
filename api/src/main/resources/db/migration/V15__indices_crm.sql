-- Índices de consulta do CRM/Financeiro/Chat e folga na coluna usuario.perfil (antes VARCHAR(10), no limite com FINANCEIRO).
CREATE INDEX IF NOT EXISTS ix_orcamento_pedido ON orcamento (pedido_id) WHERE pedido_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_orcamento_status_fechado ON orcamento (status, fechado_em) WHERE fechado_em IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_compromisso_cliente ON compromisso (cliente_id);
CREATE INDEX IF NOT EXISTS ix_compromisso_vendedor ON compromisso (vendedor_id) WHERE vendedor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_mensagem_nao_lida ON mensagem_whatsapp (cliente_id) WHERE entrada AND NOT lida;

ALTER TABLE usuario ALTER COLUMN perfil TYPE VARCHAR(20);
