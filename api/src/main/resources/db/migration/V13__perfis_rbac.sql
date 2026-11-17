-- RBAC da navegação: perfis GERENTE e FINANCEIRO além de ADMIN, VENDEDOR e EDITOR (legado).
ALTER TABLE usuario DROP CONSTRAINT usuario_perfil_check;
ALTER TABLE usuario ADD CONSTRAINT usuario_perfil_check
  CHECK (perfil IN ('ADMIN', 'GERENTE', 'VENDEDOR', 'FINANCEIRO', 'EDITOR'));
