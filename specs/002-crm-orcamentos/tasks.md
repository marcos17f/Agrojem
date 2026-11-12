# Tarefas — CRM fase 1

Cada bloco é um commit; `./mvnw verify`, lint, `tsc` e build verdes antes de fechar.

## Etapa 2 — Banco, perfis e configuração
- [x] T01 `V4__crm.sql`: frente na categoria (seed por slug), perfil VENDEDOR, `usuario_frente`, `configuracao_crm`,
  `cliente`, `pedido_site`, `orcamento`, `orcamento_item`, `orcamento_evento`, `carteira_transferencia`
- [x] T02 Entidades e enums (`Frente`, `Origem`, `StatusOrcamento`, `FormaPagamento`, `MotivoPerda`, `Cultura`)
- [x] T03 `Usuario` com frentes; `UsuarioController` aceita VENDEDOR + frentes (vendedor sem frente é recusado)
- [x] T04 `SegurancaConfig`: rotas do CRM, catálogo só leitura para VENDEDOR, EDITOR fora do CRM
- [x] T05 `GET/PUT /v1/admin/crm/configuracao` (só ADMIN, com versão)
- [x] T06 Testes: acesso por perfil (ADMIN, EDITOR, VENDEDOR) em cada grupo de rotas

## Etapa 3 — Clientes
- [x] T07 Normalização de WhatsApp (teste unitário com variações)
- [x] T08 CRUD de cliente (sem DELETE; arquivar), único por WhatsApp (409 indicando o existente)
- [x] T09 Visibilidade: vendedor vê carteira + sem dono; 403 nos outros
- [x] T10 Transferência de carteira (só ADMIN) com registro
- [x] T11 Ficha: orçamentos, valor total ganho, última compra (entra na etapa 4, depende do funil)

## Etapa 4 — Funil
- [x] T12 `Funil`: transições permitidas, campos obrigatórios por ação, voltar, reabrir (teste unitário)
- [x] T13 Endpoints de ação + histórico + versão (409 de edição simultânea)
- [x] T14 Novo orçamento pelo painel (frente, origem, itens; atribuição por carteira/vendedor)
- [x] T15 Horas úteis (teste unitário) + alertas + números do topo + filtros
- [x] T16 Retenção: job de arquivar/anonimizar
- [x] T17 Testes de integração de cada regra da spec (US2, US4, US5)

## Etapa 5 — Pedido do site
- [x] T18 `POST /v1/orcamentos`: validação, divisão por frente, carteira, idempotência, honeypot, limites, corpo
- [x] T19 `ListaOrcamento`: WhatsApp, aceite, honeypot, número do pedido no WhatsApp, fallback
- [x] T20 Testes de integração (US1) e ajuste do E2E do orçamento

## Etapa 6 — Painel: Funil
- [x] T21 Tipos e esquemas Zod do CRM
- [x] T22 Tela Funil (Kanban) com números, filtros, Meu foco, colunas recolhíveis, alertas, ações e janelas
- [x] T23 Tela "+ Novo orçamento"
- [x] T24 Menu por perfil

## Etapa 7 — Painel: Clientes e configurações
- [ ] T25 Lista e ficha de cliente, transferência de carteira
- [ ] T26 Configurações do CRM (expediente, prazos)
- [ ] T27 Usuários com perfil Vendedor e frentes; frente na categoria

## Etapa 8 — Ponta a ponta
- [ ] T28 E2E: pedido do site → funil → assumir → proposta → ganho; vendedor sem permissão
- [ ] T29 Teste manual com base zerada e 4 clientes fictícios `(00) 90000-000N`
- [ ] T30 Manual do painel e README
