# Registro de decisões de arquitetura (ADR)

Cada decisão registra o **contexto**, o que foi **decidido**, as **consequências** e **quando rever**. Decisão nova entra no fim com o próximo número; decisão trocada não é apagada: muda o status para "Substituída por ADR-XXX".

| # | Decisão | Status |
|---|---|---|
| [001](#adr-001-site-estático-com-revalidação-sob-demanda) | Site estático com revalidação sob demanda | Aceita |
| [002](#adr-002-proxy-do-painel-com-cookie-no-mesmo-domínio) | Proxy do painel com cookie no mesmo domínio | Aceita |
| [003](#adr-003-jwt-em-cookie-com-conferência-no-banco) | JWT em cookie com conferência no banco | Aceita |
| [004](#adr-004-autoridade-na-api-e-isolamento-por-carteira) | Autoridade na API e isolamento por carteira | Aceita |
| [005](#adr-005-custo-baixo-com-cold-start-controlado) | Custo baixo com cold start controlado | Aceita (rever com plano pago) |
| [006](#adr-006-sem-inicialização-preguiçosa-global) | Sem inicialização preguiçosa global | Aceita |
| [007](#adr-007-trava-otimista-em-vez-de-última-gravação-vence) | Trava otimista em vez de "última gravação vence" | Aceita |
| [008](#adr-008-produto-nunca-é-apagado) | Produto nunca é apagado | Aceita |
| [009](#adr-009-um-orçamento-por-frente) | Um orçamento por frente | Aceita |
| [010](#adr-010-campanhas-anti-bloqueio-e-sem-polling-ocioso) | Campanhas anti-bloqueio e sem polling ocioso | Aceita |
| [011](#adr-011-whatsapp-só-vira-cliente-quem-pede-atendimento) | WhatsApp: só vira cliente quem pede atendimento | Aceita |
| [012](#adr-012-fotos-em-webp-no-r2) | Fotos em WebP no R2 | Aceita |
| [013](#adr-013-testes-de-integração-contra-postgresql-real) | Testes de integração contra PostgreSQL real | Aceita |
| [014](#adr-014-jobs-diários-no-horário-comercial) | Jobs diários no horário comercial | Aceita |

---

## ADR-001: Site estático com revalidação sob demanda

**Contexto.** O site vende pelo Google e pelo WhatsApp: precisa abrir rápido, ser indexável e continuar no ar mesmo com a API dormindo ou fora.

**Decisão.** Páginas geradas no servidor e guardadas em cache (ISR) com tags `produtos`, `promocoes` e `loja`. Depois de salvar, a API chama `POST /api/revalidar` e só as páginas daquelas tags são refeitas. Fallback: `revalidate: 3600`.

**Consequências.**
- ✅ Página servida do cache; a API não é chamada a cada visita.
- ✅ API fora = site no ar com a última versão. Sem `API_URL`, o site usa os dados de reserva.
- ⚠️ Se o webhook falhar, a mudança pode levar até 1 hora para aparecer.

## ADR-002: Proxy do painel com cookie no mesmo domínio

**Contexto.** Site na Vercel e API no Render, em domínios diferentes.

**Decisão.** O painel nunca chama o Render direto. Tudo passa por `src/app/api/v1/[...caminho]/route.ts`, e o cookie `agrojem_sessao` fica no domínio do site.

**Consequências.**
- ✅ Sem token em `localStorage` (protege contra roubo por XSS), sem preflight de CORS, e o `middleware.ts` consegue proteger `/admin`.
- ⚠️ Um salto a mais e o limite `maxDuration` da Vercel (60 s, com 503 amigável).

## ADR-003: JWT em cookie com conferência no banco

**Contexto.** JWT puro não pode ser revogado antes de vencer; sessão em tabela exige escrita por login.

**Decisão.** JWT HMAC-SHA256 de 8 h em cookie `HttpOnly`, mas a cada requisição a API confere `perfil`, `ativo` e `sessao_desde` do usuário no banco.

**Consequências.** ✅ Trocar a senha ou desativar alguém derruba as sessões na requisição seguinte; mudar o perfil vale na hora. ⚠️ Uma leitura por requisição (pela chave primária).

## ADR-004: Autoridade na API e isolamento por carteira

**Contexto.** Vendedores não podem ver clientes uns dos outros, e esconder na tela não protege.

**Decisão.** Perfis por rota em `SegurancaConfig` com `denyAll` no fim; os serviços do CRM conferem carteira, frente e perfil em toda leitura e escrita.

**Consequências.** ✅ Trocar o id na URL não dá acesso (anti-IDOR), coberto por `CrmAcessoIT`. ⚠️ Toda consulta nova do CRM precisa aplicar o filtro de carteira.

## ADR-005: Custo baixo com cold start controlado

**Contexto.** O Render grátis dorme depois de 15 min e roda com 0,1 vCPU e 512 MB (boot de até ~109 s). O Neon grátis suspende depois de 5 min parado e tem cota de 100 CU-h/mês, que **já estourou uma vez** (ping 24 h + conexão fixa do Hikari + painel esquecido aberto).

**Decisão.**
1. `GET /v1/ping` não toca no banco: o keep-alive externo acorda só a API.
2. Hikari com `minimum-idle: 0`: sem conexão parada, o Neon pode suspender.
3. Badges do painel só com a aba visível.
4. Agendador de campanhas não consulta o banco sem campanha em andamento ([ADR-010](#adr-010-campanhas-anti-bloqueio-e-sem-polling-ocioso)).
5. Boot enxuto: JAR extraído, `TieredStopAtLevel=1`, `SerialGC`, `S3Client` sob demanda, `JPA_DDL_AUTO=none`.
6. Aquecimento na experiência: login e orçamento chamam `/api/saude` enquanto a pessoa digita; o login tenta de novo uma vez.
7. `render.yaml` declara o plano **starter** (sempre ligado) para o webhook do WhatsApp responder a qualquer hora.

**Consequências.** ✅ Tudo continua útil no plano pago; para migrar, basta desligar o cron. ⚠️ No plano grátis, o webhook do WhatsApp fora do horário do cron chega com a API dormindo.

## ADR-006: Sem inicialização preguiçosa global

**Decisão.** Só o `S3Client` é criado sob demanda; `spring.main.lazy-initialization` fica desligado.

**Motivo.** Com a inicialização preguiçosa global, beans `@Scheduled` que ninguém injeta não são criados, e a virada de promoções, as campanhas e a retenção LGPD parariam **em silêncio**.

## ADR-007: Trava otimista em vez de "última gravação vence"

**Decisão.** `@Version` em produto, promoção, loja, cliente, orçamento e configuração do CRM. O painel manda a versão que abriu; versão antiga recebe 409.

**Consequências.** ✅ Ninguém apaga o trabalho do outro sem perceber. ⚠️ Quem recebe 409 precisa recarregar e refazer a mudança.

## ADR-008: Produto nunca é apagado

**Decisão.** Produto é desativado; trocar o slug grava o antigo em `produto_slug_antigo` e o site responde 308. Cliente é arquivado.

**Consequências.** ✅ Links do Google e do WhatsApp continuam funcionando; métricas antigas preservadas.

## ADR-009: Um orçamento por frente

**Contexto.** Drones, irrigação e a loja geral têm vendedores e ciclos diferentes.

**Decisão.** Um pedido do site com itens de várias frentes vira um orçamento por frente, roteado ao dono da carteira (se ativo e atender a frente) ou à fila da frente.

**Consequências.** ✅ Cada equipe vê só o que é dela. ⚠️ Um pedido pode virar até três cards.

## ADR-010: Campanhas anti-bloqueio e sem polling ocioso

**Contexto.** Envio em massa pelo WhatsApp não oficial (Evolution) pode bloquear o número; um agendador consultando o banco a cada 5 s fazia ~9.360 consultas por dia e impedia o Neon de dormir.

**Decisão.** Uma mensagem por vez, intervalo sorteado de 15 a 35 s, só no expediente, com teto diário (`CAMPANHAS_LIMITE_DIA`). Flag `AtomicBoolean` em memória: sem campanha `ENVIANDO`, o agendador não toca no banco (começa ligada para retomar depois de um reinício). Chamada à Evolution fora da transação.

## ADR-011: WhatsApp: só vira cliente quem pede atendimento

**Contexto.** O número da loja também recebe conversas pessoais e spam.

**Decisão.** Número desconhecido só vira cliente se a mensagem pedir orçamento, preço ou produto. Mensagem enviada pelo celular da loja entra no chat só se o contato já for cliente.

**Consequências.** ✅ CRM limpo. ⚠️ A lista de palavras está fixa no código (`ConversaService`).

## ADR-012: Fotos em WebP no R2

**Decisão.** Toda foto enviada é convertida para WebP em 640, 1080 e 1920 px. Em produção vai para o bucket R2 `agrojem-fotos`, servido pela URL pública; em dev, para uma pasta local.

**Consequências.** ✅ Site leve; fotos não somem quando a API reinicia (disco do Render é efêmero).

## ADR-013: Testes de integração contra PostgreSQL real

**Decisão.** Testes de integração com Testcontainers (PostgreSQL 16), não H2. O CI também roda o ponta a ponta com banco zerado: painel → API → webhook → site → link do WhatsApp.

**Consequências.** ✅ `CHECK`, `ON CONFLICT`, `FOR UPDATE` e as migrações são testados de verdade. ⚠️ Precisa de Docker para rodar a suíte localmente.

## ADR-014: Jobs diários no horário comercial

**Decisão.** Virada de promoções (07:10), retenção de cliques (07:20) e retenção do CRM (07:30), no fuso `America/Fortaleza`, em vez de madrugada.

**Motivo.** No plano grátis a API dorme de madrugada; nesse horário ela já está acordada.
