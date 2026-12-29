# Operação

## Sumário

1. [Pré-requisitos](#1-pré-requisitos)
2. [Rodar localmente](#2-rodar-localmente)
3. [Ambientes](#3-ambientes)
4. [Variáveis de ambiente](#4-variáveis-de-ambiente)
5. [Deploy](#5-deploy)
6. [CI e testes](#6-ci-e-testes)
7. [Backup e restauração](#7-backup-e-restauração)
8. [Monitoramento](#8-monitoramento)
9. [Runbook de incidentes](#9-runbook-de-incidentes)
10. [Antes de publicar (checklist)](#10-antes-de-publicar-checklist)
11. [Roadmap](#11-roadmap)

---

## 1. Pré-requisitos

| Ferramenta | Versão |
|---|---|
| Node.js | 20+ (o CI usa 22) |
| Java (JDK) | 21 |
| Docker | Para o PostgreSQL local e para os testes (Testcontainers) |
| TypeScript | 5 |

## 2. Rodar localmente

```bash
# API (http://localhost:8080, Swagger em /docs)
cd api
cp .env.example .env              # ADMIN_EMAIL, ADMIN_SENHA, REVALIDATE_SECRET...
docker compose up -d postgres     # porta 5432 ocupada? POSTGRES_PORTA=5433
./mvnw spring-boot:run

# Site + painel (http://localhost:3000 e /admin)
cd ..
cp .env.example .env.local        # API_URL=http://localhost:8080 e o mesmo REVALIDATE_SECRET
npm install
npm run dev                       # o predev gera as imagens (scripts/imagens.mjs)
```

- **Sem `API_URL`**, o site roda sozinho com os dados de reserva de `src/lib/produtos.ts` e `src/lib/site.ts`.
- **Sem `EVOLUTION_API_URL`**, o WhatsApp fica desligado e o resto funciona.
- **Antivírus que inspeciona HTTPS:** `MAVEN_OPTS="-Djavax.net.ssl.trustStoreType=Windows-ROOT"`.

## 3. Ambientes

| | Dev | Homologação | Produção |
|---|---|---|---|
| Site | `localhost:3000` | domínio próprio com `NAO_INDEXAR=1` | `https://agrojemmultigraos.com.br` (Vercel) |
| API | Docker/local | instância **própria** | Render `agrojem-api` |
| Banco | Docker | banco **próprio** | Neon (AWS us-east-1) |
| Fotos | pasta `api/uploads` | bucket R2 **separado** | bucket R2 `agrojem-fotos` |
| Segredos | os de exemplo | próprios, **diferentes** de produção | próprios |
| GA4 | vazio | vazio | ID real |
| Dados | seed | seed + fictícios (telefone `(00) 90000-000N`, sem CPF) | reais |

Homologação **nunca** aponta para o banco, o bucket ou os segredos de produção. Com `NAO_INDEXAR=1` (no build), `robots.txt` bloqueia tudo e toda resposta sai com `X-Robots-Tag: noindex`.

Outros domínios liberados no CORS da API: `www.agrojemmultigraos.com.br`, `agrojem.abase89.com.br` e `agrojem.vercel.app`.

## 4. Variáveis de ambiente

### Site (Vercel / `.env.local`)

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Domínio público (canonical, sitemap, JSON-LD) |
| `API_URL` | Endereço da API; só o servidor do site usa. Vazio = dados de reserva |
| `REVALIDATE_SECRET` | Senha do webhook de revalidação; **igual** à da API |
| `NEXT_PUBLIC_GA_ID` | GA4; só carrega depois do aceite de cookies |
| `NAO_INDEXAR` | `1` só em homologação |

### API (Render / `api/.env`)

| Variável | Para quê | Observação |
|---|---|---|
| `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD` | Banco | Neon: `jdbc:postgresql://<host>/<banco>?sslmode=require` |
| `SITE_URL` | Site que recebe o webhook de revalidação | Em `https://`, ativa a checagem de segredos fortes |
| `CORS_ORIGENS` | Domínios do site | Separados por vírgula |
| `JWT_SEGREDO`, `IP_SEGREDO` | Assinatura da sessão e HMAC do IP | 32+ caracteres; o Render gera |
| `REVALIDATE_SECRET` | Webhook do site | 32+ caracteres, igual à Vercel |
| `ADMIN_EMAIL`, `ADMIN_SENHA` | Primeiro administrador | Só usado se não houver usuário |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE` | WhatsApp | Sem URL = desligado. Chave e instância precisam bater com a Evolution |
| `CAMPANHAS_LIMITE_DIA` | Teto de mensagens de campanha por dia | Padrão 200 |
| `IMAGENS_ARMAZENAMENTO` | `local` ou `r2` | Produção: `r2` |
| `IMAGENS_PASTA`, `IMAGENS_TAMANHO_MAXIMO`, `IMAGENS_URL_PUBLICA` | Fotos | Em R2, a URL pública do bucket |
| `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY`, `R2_SECRET_KEY` | Cloudflare R2 | Token com permissão só no bucket |
| `JPA_DDL_AUTO` | `none` em produção | O Flyway cuida do schema |
| `DB_POOL_MAX` | Conexões com o banco | Padrão 5 (Neon grátis). VPS com Postgres local: 15 |
| `HEALTH_DB` | Health check testa o banco | Padrão `false` (Neon grátis). VPS: `true` |
| `SPRINGDOC_API_DOCS_ENABLED`, `SPRINGDOC_SWAGGER_UI_ENABLED` | Swagger | `false` em produção |
| `JAVA_TOOL_OPTIONS` | Memória e boot | Definida no `render.yaml` |

**Gerar segredo:** `openssl rand -hex 32`. Nenhum segredo vai para o navegador nem para o Git (`.env*.local` e `api/CREDENCIAIS.md` estão no `.gitignore`).

## 5. Deploy

```mermaid
flowchart LR
    br["Branch de trabalho"] -->|"PR + CI verde"| main["main"]
    main -->|push| vercel["Vercel: build do site"]
    main -->|"push com mudança em api/"| render["Render: build Docker da API"]
    render --> hc{"/actuator/health ok?"}
    hc -->|sim| troca["Troca para a versão nova"]
    hc -->|não| antiga["Versão antiga segue no ar"]
    render -->|na subida| fly["Flyway aplica migrações novas"]
```

**Push em `main` é deploy em produção.**

### API no Render
- Blueprint em `render.yaml` (New → Blueprint → este repositório). Campos `sync: false` são pedidos na tela do Render.
- `rootDir: api`: só redeploya quando muda algo em `api/`.
- `render.yaml` declara o plano **starter** (sempre ligado). **Confira no painel do Render qual plano está ativo**: se for o grátis, configure o keep-alive abaixo.

### Keep-alive (só no plano grátis)
`cron-job.org` → `GET https://agrojem-api.onrender.com/v1/ping`, a cada 10 min, das 07h às 20h, de segunda a sábado (`America/Sao_Paulo`), timeout 30 s. Esperado: `200 {"ok":true}`. O `/v1/ping` não toca no banco. **Não deixe o ping 24 h**: isso já estourou a cota do Neon.

### Site na Vercel
- `API_URL`, `NEXT_PUBLIC_SITE_URL` e `REVALIDATE_SECRET` no projeto.
- O `prebuild` gera as imagens (`scripts/imagens.mjs`).

### VPS (planejado)

- **Máquina:** 2 vCPU ou mais e 2 GB+ de RAM (API ~1 GB, Postgres, site). No teste de carga de 28/12/2026, meia CPU com 5 conexões engasgou com 20 pessoas no painel; 2 CPUs com 20 conexões aguentaram 200 sem erro.
- **API:** `HEALTH_DB=true`, `DB_POOL_MAX=15`, `JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -XX:MaxRAMPercentage=70"` (sem o `TieredStopAtLevel=1` do Render: ele acelera o boot e corta a vazão). `SITE_URL` pode ser `http://127.0.0.1:3000`: a revalidação usa HTTP/1.1 fixo.
- **Uma instância só:** rate limit, cache de fotos e agendadores ficam em memória; duas instâncias mandariam campanha em dobro.
- **HTTPS:** proxy reverso (Caddy ou Nginx + Certbot) com renovação automática; o monitor abaixo também avisa certificado vencendo.
- **Backup:** `scripts/backup-banco.sh` no cron às 03:00 com `BACKUP_REMOTO` apontando para fora da VPS (rclone para R2/Drive). Sem cópia externa, perder a VPS é perder os dados.
- **Monitor externo:** UptimeRobot (grátis) a cada 5 min em `https://<api>/actuator/health` (com `HEALTH_DB=true`, banco fora = alerta) e na home do site; alerta por e-mail/WhatsApp e de vencimento do certificado.
- **Antes de virar o DNS:** restaurar o dump do Neon, subir a API (o Flyway confere as migrações), rodar o smoke do rollback (passo 4) e homologar.

### Rollback (voltar para a versão anterior)

**Quando acionar:** login do painel, pedido de orçamento do site ou recebimento do WhatsApp quebrados por mais de 10 minutos depois de um deploy, ou erro 5xx em mais de 5% das chamadas. **Quem decide:** o Marcos. **Metas:** voltar em até 2 h (RTO) e perder no máximo 24 h de dados (RPO, backup diário).

1. **Antes de subir:** anote o commit que está no ar (`git log -1 main`) e faça um `pg_dump` (seção 7) se a versão traz migração nova.
2. **Código sem migração nova:** `git revert <commit>` em uma branch, PR e merge em `main`. O deploy refaz a versão anterior. No Render e na Vercel também dá para clicar em **Rollback** no deploy anterior (mais rápido, mas o `main` continua com o código novo: faça o revert depois).
3. **Com migração nova (Flyway):** o Flyway não desfaz migração. Se a versão antiga não roda com o schema novo, restaure o `pg_dump` feito no passo 1 (seção 7) e só então volte o código. Migrações que só **acrescentam** (coluna nova com padrão, tabela nova) deixam a versão antiga rodando: prefira esse tipo.
4. **Conferir:** login no painel, uma página de produto no site e `/actuator/health`.

## 6. CI e testes

```bash
cd api && ./mvnw -B verify                                   # ~108 testes, PostgreSQL real (Testcontainers)
npm test && npm run lint && npx tsc --noEmit && npm run build
BASE_URL=http://localhost:3000 npx playwright test e2e/painel.spec.ts --project=desktop
BASE_URL=http://localhost:3000 npx playwright test e2e/sem-diferenca.spec.ts   # comparação visual e SEO
```

**CI** (`.github/workflows/ci.yml`), em todo push e pull request:

| Job | O que faz |
|---|---|
| `api` | `./mvnw -B verify` (Java 21) |
| `site` | `npm test`, lint, tipos e build sem `API_URL` (prova que os dados de reserva funcionam) |
| `e2e` | Sobe PostgreSQL 16, API e site, e roda o ponta a ponta: painel → API → webhook → site → link do WhatsApp |

Os testes do painel criam e depois desativam um produto e uma promoção. Se um teste parar no meio, desative "Kit Teste E2E…" ou "Oferta E2E…" no painel.

| Suíte | Destaques |
|---|---|
| `*IT` (integração) | `AuthIT`, `CrmAcessoIT` (isolamento por carteira), `OrcamentoIT` (funil), `PedidoIT`, `ConsistenciaIT` (travas), `WhatsappCardIT` |
| Unitários | `FunilTest`, `HorasUteisTest`, `CampanhaServiceTest`, `ConversaServiceTest`, `LimitadorTest`, `LimiteCorpoTest`, `AppPropsTest` |
| Painel | `nav.config.test.ts` (menu por perfil), `crm.test.ts` |

## 7. Backup e restauração

- **Neon:** histórico de restauração do próprio serviço (no plano grátis, janela curta).
- **Recomendado:** `pg_dump` diário com retenção de pelo menos 7 dias, guardado fora do Neon e com acesso restrito (tem dados pessoais).

```bash
pg_dump --no-owner --no-privileges "postgresql://USUARIO:SENHA@HOST/BANCO?sslmode=require" | gzip > agrojem_$(date +%F).sql.gz
gunzip -c agrojem_AAAA-MM-DD.sql.gz | psql "postgresql://...banco-destino..."
```

As fotos ficam no R2 e não entram no `pg_dump`.

**Restauração testada em 28/12/2026** (banco local, formato custom do `pg_dump`): 23 tabelas com a mesma contagem de linhas e o mesmo MD5 dos produtos depois de restaurar num Postgres vazio.

```bash
pg_dump -Fc --no-owner "postgresql://..." -f agrojem.dump
pg_restore --no-owner -d "postgresql://...banco-vazio..." agrojem.dump
# conferir: contagem por tabela igual nos dois bancos e 16+ linhas em flyway_schema_history
```

**VPS:** agende o `pg_dump` no cron da própria máquina e copie o arquivo para fora dela (outro servidor, R2 ou Drive). Backup no mesmo disco não protege contra perda da VPS.

## 8. Monitoramento

| O quê | Onde |
|---|---|
| API no ar | Health check do Render (`/actuator/health`) |
| Keep-alive | Histórico do cron-job.org (plano grátis) |
| Cota do banco | Painel do Neon → CU-h do mês |
| Revalidação | Log `Revalidação do site falhou` no Render |
| WhatsApp | `/admin/configuracoes/whatsapp` e log `Webhook WhatsApp recusado` |
| Negócio | `/admin` (início), `/admin/relatorios`, `/admin/metricas` |

## 9. Runbook de incidentes

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Login demora fora do horário comercial | API acordando (plano grátis) | Normal fora da janela do cron. O login tenta de novo uma vez sozinho. No horário, conferir o cron-job.org |
| `503 Servidor acordando` | O proxy da Vercel chegou a 55 s antes de a API subir | Esperar ~10 s e tentar de novo; nos logs do Render, procurar erro de conexão com o Neon ou variável faltando |
| A API não sobe em produção | Segredo de exemplo ou com menos de 32 caracteres | Gerar com `openssl rand -hex 32` |
| Neon suspenso por cota | CU-h do mês esgotadas | Conferir se não há ping 24 h, painel aberto esquecido ou campanha travada em `ENVIANDO`; esperar a virada do mês ou subir de plano |
| Mensagens do WhatsApp não chegam no painel | Chave ou instância divergentes, ou webhook não apontado | Comparar `EVOLUTION_API_KEY`/`EVOLUTION_INSTANCE` com a Evolution; webhook em `/v1/publico/whatsapp/webhook` com `MESSAGES_UPSERT` |
| Mensagem de número novo não virou cliente | Não pediu orçamento/preço/produto | Esperado ([ADR-011](DECISOES.md#adr-011-whatsapp-só-vira-cliente-quem-pede-atendimento)); cadastrar o cliente à mão |
| Campanha não está enviando | Fora do expediente, teto do dia atingido ou Evolution desconectada | Conferir o expediente em `/admin/configuracoes/funil` e o status do WhatsApp; retoma sozinha no próximo horário útil |
| Alteração no painel não apareceu no site | `REVALIDATE_SECRET` diferente entre Render e Vercel | Igualar; mesmo assim, a página se atualiza em até 1 h. Na VPS com `SITE_URL=http://...`, precisa da versão com HTTP/1.1 fixo na `Revalidacao` (28/12/2026) |
| `409` ao salvar | Outra pessoa salvou antes | Recarregar a tela e refazer a mudança |
| Foto sumiu depois de reiniciar a API | `IMAGENS_ARMAZENAMENTO=local` em produção | Usar `r2` (o disco do Render é apagado a cada deploy) |
| Teste de integração não roda localmente | Docker parado | Subir o Docker (Testcontainers) |

## 10. Antes de publicar (checklist)

- [ ] CI verde no commit que vai subir, e o mesmo commit conferido em homologação
- [ ] Nenhum `PENDENTE` nas variáveis (domínio, GA4, horário, cidades atendidas, coordenadas da loja)
- [ ] Segredos próprios para `JWT_SEGREDO`, `REVALIDATE_SECRET` e `IP_SEGREDO`
- [ ] Senha forte do primeiro administrador (10+ caracteres) e usuários de teste removidos
- [ ] `IMAGENS_ARMAZENAMENTO=r2` com as credenciais certas
- [ ] Plano do Render confirmado (starter, ou grátis com o keep-alive)
- [ ] Backup diário ligado
- [ ] Google Search Console e Perfil da Empresa com o mesmo endereço e telefone
- [ ] Logo oficial em SVG e fotos reais em alta

## 11. Roadmap

Priorizado por impacto comercial e esforço:

| Prioridade | Item | Por quê |
|---|---|---|
| P0 | **Mídia no chat do WhatsApp** | Produtores mandam áudio, foto de peça ou talhão e PDF. Hoje mensagens sem texto são ignoradas; começar com marcadores (`[Áudio]`, `[Imagem]`) e depois exibir |
| P1 | **Pós-venda ao marcar GANHO** | Criar entrega/instalação na data prevista e lembrete de revisão em 30 dias |
| P1 | **Campanhas segmentadas** | Usar culturas, área (ha), cidade/UF e frentes do cliente; botão de pausar/cancelar |
| P1 | **Financeiro competência × caixa** | Barter em sacas, financiamento rural, boleto safra, com parcelas previstas/recebidas/atrasadas |
| P2 | **Proposta em PDF com alçada de desconto** | Tabela de preços interna e aprovação de desconto acima de X% |
| P2 | **Dados fiscais e localização da fazenda** | CPF/CNPJ, inscrição de produtor rural e coordenadas |
| P2 | **Infraestrutura ao crescer** | Plano sempre ligado, `Limitador` em Redis com mais de uma instância, badges com `COUNT(*)` dedicados |
