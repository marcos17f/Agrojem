# Plano técnico — CRM fase 1: Orçamentos e clientes

Spec: [spec.md](spec.md). Referência de experiência: painel do A Arca Pet (Kanban com números no topo, "Meu foco",
colunas recolhíveis, cards com "Assumir"), com a identidade visual e os componentes que o painel do Agrojem já tem
(`Painel`, `Titulo`, `Campo`, `usePainel`, classes `btn-*`, `campo`, `rotulo`).

## Decisões

- **Banco (V4__crm.sql)**, só tabelas e colunas novas; seed por slug, nunca por id:
  - `categoria.frente` (`GURGUEIA` | `DRONES` | `IRRIGACAO`), preenchida pelo slug das 8 categorias atuais.
  - `usuario.perfil` aceita `VENDEDOR`; `usuario_frente (usuario_id, frente)`.
  - `configuracao_crm` (linha única, como `loja`): validade da proposta, horas para "esfriando", dias para "sem
    resposta" e o **expediente estruturado** (dia da semana, início, fim). O horário da loja é texto livre e não serve
    para calcular horas úteis.
  - `cliente` (WhatsApp único `55` + DDD + número), `pedido_site`, `orcamento`, `orcamento_item`, `orcamento_evento`,
    `carteira_transferencia`. Valores em `NUMERIC(14,2)`. `CHECK` nos enums e nas regras que o banco consegue garantir.
- **API**: pacote `crm` (cliente, orcamento, pedido, configuração). Regras de transição numa classe só
  (`Funil`), testada isoladamente e pelos endpoints. Ações por endpoint próprio (`POST /orcamentos/{id}/assumir`,
  `/proposta`, `/negociacao`, `/ganho`, `/perdido`, `/voltar`, `/reabrir`, `/responsavel`), nunca um PUT genérico de
  status (lição do Arca Pet: "puxar serviço" pelo PUT de edição sempre falhava).
- **Permissões** no `SegurancaConfig` e no serviço:
  - `/v1/admin/crm/**`: ADMIN e VENDEDOR. EDITOR recebe 403.
  - Catálogo: GET também para VENDEDOR; escrita só ADMIN e EDITOR.
  - Dono do card, carteira e frente conferidos no serviço (403 com mensagem).
- **Pedido público** `POST /v1/orcamentos`: campo invisível, `Limitador` por IP (10/h) e por número (5/h), filtro que
  recusa corpo JSON acima de 64 KB nas rotas públicas, pedido idêntico do mesmo número em 2 min devolve o mesmo
  número de pedido.
- **Site**: `ListaOrcamento` ganha WhatsApp, aceite de promoções e o campo invisível. Abre a aba do WhatsApp **antes**
  de chamar a API (senão o navegador bloqueia o pop-up) e troca o endereço quando o número do pedido chega; se a API
  falhar ou passar de 4 s, abre com a mensagem de hoje.
- **Painel**: menu por perfil.
  - **Funil** (Kanban): números do topo, filtros, "Meu foco", colunas recolhíveis, cards com alertas e botões; janelas
    de proposta, ganho e perdido; atualização a cada 30 s.
  - **Clientes**: lista e ficha.
  - **"+ Novo orçamento"**.
  - **Configurações do CRM** (só ADMIN).
  - **Usuários**: perfil Vendedor com as frentes.
  - **Categorias**: campo frente.
- **Horas úteis**: função pura sobre o expediente, no fuso `America/Fortaleza`, com teste unitário.
- **Retenção (FR-010)**: job diário arquiva e anonimiza pedidos do site parados há 12 meses (prazo em configuração).

## Etapas (um commit cada, testes verdes)

1. Plano e tarefas.
2. Banco + perfis + configuração do CRM (migração, entidades, segurança, testes de acesso).
3. Clientes na API (único por WhatsApp, carteira, transferência, visibilidade do vendedor).
4. Funil na API (transições, permissões, histórico, alertas, números, filtros, retenção).
5. Pedido do site na API + formulário do site.
6. Painel: Funil (Kanban) e novo orçamento.
7. Painel: Clientes, ficha, configurações do CRM, usuários com frentes, frente na categoria.
8. E2E, teste de ponta a ponta com base zerada, manual do painel.
