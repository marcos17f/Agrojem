# Arquitetura, Segurança e Operação — Agrojem & Multigrãos

Documento técnico de referência (nível sênior) para manutenção, auditoria, onboarding de engenheiros e operação em produção do site público, painel CRM e API.

---

## 1. Visão Geral da Arquitetura

```mermaid
flowchart LR
  Visitante["Visitante / Produtor"] -->|HTTPS| Vercel["Site + Painel (Next.js 15 / Vercel)"]
  Equipe["Equipe (Admin / Gerente / Vendedor / Financeiro / Editor)"] -->|HTTPS /admin| Vercel

  Vercel -->|"ISR (cache por tag, 1h fallback)"| Render["API Spring Boot 3.5 / Java 21 (Render)"]
  Vercel -->|"Proxy /api/v1/* (cookie httpOnly, maxDuration=60s)"| Render
  Vercel -->|"Warm-up /api/saude/ -> /actuator/health"| Render
  Render -->|"Webhook POST /api/revalidar (async AFTER_COMMIT)"| Vercel

  Render -->|"JDBC + HikariCP (min-idle=1, max-lifetime=4m)"| Neon["PostgreSQL 16 (Neon)"]
  Render -->|"S3 API lazy (WebP 640/1080/1920)"| R2["Cloudflare R2"]
  Render <-->|"Envio + Webhook MESSAGES_UPSERT"| Evolution["Evolution API (WhatsApp)"]
  Cron["cron-job.org (07h–20h, 10/10 min)"] -->|"GET /v1/ping (sem DB)"| Render
```

### Princípios arquiteturais
- **Site público resiliente a quedas da API:** páginas servidas estaticamente com ISR (`revalidate: 3600` + revalidação sob demanda por tag `produtos`, `promocoes`, `loja`). Se a API hibernar ou cair, o site público continua no ar com a última versão válida.
- **Mesmo domínio para sessão (sem token no JavaScript):** o painel nunca chama o domínio do Render diretamente. Tudo passa pelo proxy [`src/app/api/v1/[...caminho]/route.ts`](../src/app/api/v1/%5B...caminho%5D/route.ts), mantendo o cookie `agrojem_sessao` (`HttpOnly`, `Secure`, `SameSite=Lax`) no domínio do site.
- **Autoridade no servidor:** o front-end esconde botões/abas para UX, mas toda regra de acesso, transição de funil, carteira e validação é imposta na API (Spring Security + Services + constraints SQL no PostgreSQL).

---

## 2. Segurança e Matriz RBAC (Defesa em Profundidade)

### Camadas de proteção
1. **Borda Next.js ([`src/middleware.ts`](../src/middleware.ts)):** redireciona `/admin/**` sem cookie `agrojem_sessao` para `/admin/login/`, aplica `X-Robots-Tag: noindex, nofollow` e `Cache-Control: no-store`.
2. **Filtro HTTP da API ([`SegurancaConfig.java`](../api/src/main/java/br/com/agrojem/api/auth/SegurancaConfig.java)):**
   - Sessão *stateless* via JWT HMAC-SHA256 (8h) lido do cookie `agrojem_sessao`.
   - **Revogação imediata:** a cada requisição autenticada, `perfil`, `ativo` e `sessaoDesde` são conferidos no banco. Desativar um usuário ou trocar a senha derruba todas as sessões abertas no instante seguinte.
   - **Anti-enumeração / timing attack:** o login usa hash BCrypt (custo 12) pré-computado (`HASH_FALSO`) quando o e-mail não existe, mantendo tempo de resposta equivalente sem queimar CPU no startup.
   - **Rate limit em memória ([`Limitador.java`](../api/src/main/java/br/com/agrojem/api/comum/Limitador.java)):** login (5 tentativas / 15 min por hash HMAC do IP), cliques WhatsApp (20 / min), pedidos públicos (10 / h por IP e 5 / h por número) + honeypot invisível (`empresa`).
   - **Limite de payload ([`LimiteCorpo.java`](../api/src/main/java/br/com/agrojem/api/comum/LimiteCorpo.java)):** 64 KB para rotas públicas do site e 256 KB para `/v1/publico/whatsapp/webhook` (suportando *chunked transfer*).
   - **Webhook Evolution ([`ConversaService.java`](../api/src/main/java/br/com/agrojem/api/crm/ConversaService.java)):** exige `EVOLUTION_API_KEY` e `EVOLUTION_INSTANCE` configuradas (não vazias) e compara o segredo em tempo constante (`MessageDigest.isEqual`). Desconectar a instância (`POST /v1/admin/whatsapp/desconectar`) ou acionar `DELETE /v1/admin/whatsapp/conversas` limpa `mensagem_whatsapp` e o cache de fotos, preservando clientes e orçamentos.
   - **Fail-fast em produção ([`AppProps.java`](../api/src/main/java/br/com/agrojem/api/comum/AppProps.java)):** com `SITE_URL` em `https://`, a API recusa subir se `JWT_SEGREDO`, `REVALIDATE_SECRET` ou `IP_SEGREDO` forem valores de exemplo ou menores que 32 caracteres.
3. **Isolamento de dados nos Services (Anti-IDOR):**
   - `ClienteService`, `OrcamentoService`, `ConversaService` e `AgendaService` validam propriedade por carteira (`vendedor_id`), frente (`DRONES`, `IRRIGACAO`, `GURGUEIA`) e perfil (`Logado.admin`: `ADMIN` ou `GERENTE`).

### Matriz de Perfis × Módulos

| Módulo / Ação | `ADMIN` | `GERENTE` | `VENDEDOR` | `FINANCEIRO` | `EDITOR` |
|---|---|---|---|---|---|
| Funil de vendas (`/admin/funil/`) | Todos + redistribuir/reabrir | Todos + redistribuir/reabrir | Sua carteira + fila das suas frentes | — | — |
| Clientes & Carteira (`/admin/clientes/`) | Todos + transferir/arquivar | Todos + transferir/arquivar | Sua carteira + sem dono | — | — |
| Agenda (`/admin/agenda/`) | Todos + agendar para equipe | Todos + agendar para equipe | Só compromissos próprios / sem dono da carteira | — | — |
| Conversas WhatsApp (`/admin/conversas/`) | Todas | Todas | Carteira própria + sem dono | — | — |
| Campanhas (`/admin/marketing/campanhas/`) | Criar e acompanhar | Criar e acompanhar | — | — | — |
| Promoções (`/admin/marketing/promocoes/`) | Gerenciar | Gerenciar | — | — | Gerenciar |
| Catálogo / Produtos (`/admin/produtos/`) | Gerenciar | Gerenciar | Somente leitura | — | Gerenciar |
| Categorias (`/admin/produtos/categorias/`) | Gerenciar | Gerenciar | — | — | Gerenciar |
| Financeiro & DRE (`/admin/financeiro/`) | Completo | — | — | Completo | — |
| Relatórios / Métricas (`/admin/relatorios/`) | Ver + CSV | Ver + CSV | — | Ver + CSV | Ver + CSV |
| Loja, WhatsApp (QR), Config CRM, Usuários | Completo | — | — | — | — |

---

## 3. Invariantes de Domínio & Regras de Negócio

### Funil de Orçamentos ([`Funil.java`](../api/src/main/java/br/com/agrojem/api/crm/Funil.java))
```
NOVO ──► EM_ATENDIMENTO ──► PROPOSTA_ENVIADA ──► NEGOCIACAO ──► GANHO
  │             │                  │                  │
  │             │                  └──────────────────┴──► GANHO (aceite direto)
  └─────────────┴──────────────────┴──────────────────┴──► PERDIDO (motivo obrigatório)
```
- Voltar etapa é permitido apenas entre etapas abertas (`NEGOCIACAO → PROPOSTA_ENVIADA → EM_ATENDIMENTO → NOVO`).
- Fechados (`GANHO`/`PERDIDO`) só podem ser reabertos por `ADMIN`/`GERENTE` com justificativa registrada no histórico.
- Pedidos vindos do site (`/v1/orcamentos`) são divididos automaticamente em **1 orçamento por frente** (`DRONES`, `IRRIGACAO`, `GURGUEIA`) e roteados para o dono da carteira (se ativo e atender a frente) ou para a fila aberta da frente. Cliques duplos em até 2 minutos são deduplicados por assinatura SHA-256.

### Concorrência e Integridade
- **Lock otimista (`@Version`):** `Produto`, `Promocao`, `Loja`, `Cliente`, `Orcamento` e `ConfiguracaoCrm` recusam sobrescrita silenciosa retornando `409 Conflict`.
- **Lock pessimista (`SELECT ... FOR UPDATE`):** `UsuarioRepository.travarAdminsAtivos()` garante que nunca reste zero `ADMIN` ativo mesmo sob duas requisições simultâneas.
- **Soft-delete / histórico:** produtos são desativados (nunca apagados) e slugs antigos viram redirecionamento `308`; clientes são arquivados (nunca apagados).

### Fuso Horário, Financeiro, Campanhas e LGPD
- **Fuso oficial da loja:** `America/Fortaleza` (UTC-3) tanto na API (`HorasUteis.FUSO`) quanto no painel (`diaLoja()`).
- **Financeiro (DRE):** soma `valorFinal` dos orçamentos `GANHO` no intervalo semiaberto `[inicioMes, inicioProximoMes)` para evitar dupla contagem às `00:00:00` do dia 1º.
- **Campanhas anti-ban + LGPD:** apenas clientes com `aceitaPromocoes = true` e não arquivados; cada mensagem inclui instrução `SAIR` (opt-out automático pelo webhook); envio espaçado (15–35 s), teto diário configurável (`CAMPANHAS_LIMITE_DIA=200`), **exclusivamente dentro do expediente configurado** (`HorasUteis.dentroDoExpediente`) e com cópia gravada no chat do cliente.
- **Minimização LGPD (jobs diários no horário comercial):**
  - `07:10` — `PromocaoService.virarODia()`: desativa promoções vencidas e revalida o site.
  - `07:20` — `RetencaoCliques.apagarAntigos()`: apaga cliques anônimos com mais de 400 dias.
  - `07:30` — `RetencaoCrm.aplicar()`: anonimiza contatos frios vindos do site sem vendedor/compra/aceite após `retencaoMeses`.

---

## 4. Decisões Arquiteturais (ADRs)

### ADR-01 — Proxy Next.js (`/api/v1/*`) com Cookie `httpOnly`
- **Contexto:** site na Vercel (`agrojem.vercel.app`) e API no Render (`agrojem-api.onrender.com`), domínios diferentes.
- **Decisão:** trafegar chamadas do painel pelo route handler `/api/v1/[...caminho]` em vez de CORS direto com `Bearer` em `localStorage`.
- **Trade-offs:** (+) elimina risco de roubo de JWT por XSS, permite guarda no `middleware.ts` da Vercel e elimina preflight CORS; (-) adiciona ~1 salto de rede e fica sujeito ao `maxDuration` da Vercel (configurado explicitamente para `60s` com tratamento `503` amigável).

### ADR-02 — Estratégia de Custo Zero com Cold Start Controlado (Render Free + Neon Free)
- **Contexto:** Render Free hiberna após 15 min de inatividade e roda em 0.1 vCPU / 512 MB RAM (~109 s de boot originalmente). Neon Free suspende após 5 min e tem limite mensal de horas de computação (CU-hours).
- **Decisão combinada:**
  1. **`GET /v1/ping` sem tocar no banco** para keep-alive externo (`cron-job.org` a cada 10 min no horário comercial `07h–20h`) — mantém o Render acordado com **custo zero de CU-hours no Neon**.
  2. **Zero polling ocioso no banco:** `CampanhaService.rodar()` usa flag `AtomicBoolean` em memória e não consulta o PostgreSQL quando não há campanha `ENVIANDO` (antes fazia ~9.360 SELECTs/dia impedindo o Neon de dormir).
  3. **Jobs diários às `07:10–07:30`** em vez de madrugada, garantindo execução enquanto o Render está ativo pelo cron comercial.
  4. **Redução do boot da JVM/Spring:** JAR extraído no `Dockerfile` (`-Djarmode=tools extract`), `-XX:TieredStopAtLevel=1 -XX:+UseSerialGC -XX:MaxRAMPercentage=70`, `S3Client` do R2 *lazy*, `HASH_FALSO` constante, `JPA_DDL_AUTO=none` no Render, `spring.jmx.enabled=false` e Hikari `minimum-idle=1`, `idle-timeout=180000`, `max-lifetime=240000`.
  5. **Pré-aquecimento na UX:** `/admin/login/` e `/orcamento/` chamam `/api/saude/` (`/actuator/health`) em background ao abrir, acordando API + Neon enquanto o usuário digita, além de 1 retry automático no login se pegar o fim do cold start e reaproveitamento da `Sessao` retornada pelo `POST /v1/auth/login` (elimina `GET /v1/auth/eu` redundante).
- **Custo de reversão:** baixíssimo; ao migrar para plano *always-on* (Render Starter ou VPS), todas as otimizações continuam benéficas e basta desligar o `cron-job.org`.

### ADR-03 — Não usar `spring.main.lazy-initialization=true` global
- **Decisão:** tornar *lazy* apenas componentes pesados específicos (`S3Client` do R2) em vez de ativar inicialização preguiçosa global.
- **Motivo:** `lazy-initialization=true` global impede a instanciação de beans `@Scheduled` que não são injetados em controllers, o que quebraria silenciosamente a virada de promoções, o disparador de campanhas e os jobs de retenção LGPD.

---

## 5. Runbook de Operação e Troubleshooting

### Configuração do Keep-Alive Grátis (`cron-job.org`)
- **URL:** `https://agrojem-api.onrender.com/v1/ping`
- **Schedule:** a cada **10 minutos**
- **Janela (Advanced):** `07h` às `20h`, segunda a sábado, fuso `America/Sao_Paulo`
- **Timeout:** `30s`
- **Validação esperada:** HTTP `200` com `{"ok":true}`

### Variáveis críticas em produção
- **Render (`agrojem-api`):** `DATABASE_URL` (Neon com `sslmode=require`), `DATABASE_USER`, `DATABASE_PASSWORD`, `JWT_SEGREDO` (32+ chars), `REVALIDATE_SECRET` (32+ chars, igual à Vercel), `IP_SEGREDO` (32+ chars), `SITE_URL`, `CORS_ORIGENS`, `JPA_DDL_AUTO=none`, `IMAGENS_ARMAZENAMENTO=r2`, `R2_*`, `IMAGENS_URL_PUBLICA`, `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`.
- **Vercel (`agrojem`):** `API_URL=https://agrojem-api.onrender.com`, `NEXT_PUBLIC_SITE_URL`, `REVALIDATE_SECRET`.

### Diagnóstico rápido de incidentes

| Sintoma | Causa provável | Como verificar / resolver |
|---|---|---|
| Login demora fora do horário comercial | Render Free acordando do *sleep* | Normal fora da janela do `cron-job.org`; o login pré-aquece `/api/saude/` e faz 1 retry automático. Se ocorrer em horário comercial, conferir se o `cron-job.org` está ativo e retornando `200` em `/v1/ping`. |
| Erro `503 Servidor acordando` | Proxy da Vercel atingiu 55s antes do Render subir | Aguardar ~10s e tentar de novo; verificar logs do Render por falha de conexão com Neon ou erro de env var. |
| Mensagens do WhatsApp não chegam no painel | `EVOLUTION_API_KEY` / `EVOLUTION_INSTANCE` divergentes ou webhook não apontado para `/v1/publico/whatsapp/webhook` | Conferir status em `/admin/configuracoes/whatsapp/` e comparar `apikey`/`instance` no painel da Evolution com as env vars do Render. |
| Campanha criada não está enviando | Fora do expediente configurado, teto diário (`200`) atingido ou Evolution desconectada | Conferir expediente em `/admin/configuracoes/funil/` e status da Evolution; disparos retomam sozinhos no próximo horário útil. |
| Alteração no painel não refletiu no site | Webhook `/api/revalidar/` falhou (ex.: `REVALIDATE_SECRET` diferente) | Conferir logs `Revalidação do site falhou` no Render e igualar `REVALIDATE_SECRET` entre Render e Vercel; mesmo com falha, o ISR atualiza em até 1 hora. |
| Erro `409 Conflito` ao salvar | Duas pessoas editaram o mesmo registro ao mesmo tempo | Recarregar a tela para obter a versão atual e reaplicar a mudança. |

### Checklist de verificação antes de subir para `main`
```bash
# Backend (unitários + integração com PostgreSQL 16 via Testcontainers)
cd api && ./mvnw -B verify

# Frontend (unitários, lint, tipos e build de produção)
cd .. && npm test && npm run lint && npx tsc --noEmit && npm run build
```

---

## 6. Roadmap Recomendado (Evolução de Negócio para o Segmento Agro)

Priorizado por **impacto comercial vs esforço**:

1. **Mídia no Chat WhatsApp (P0):** produtores em campo enviam áudios, fotos de peças/talhões e PDFs. Hoje `ConversaService.extrair()` ignora mensagens sem texto — registrar inicialmente marcadores (`[Áudio]`, `[Imagem]`, `[Documento]`) e evoluir para exibição/download evita perda silenciosa de oportunidades.
2. **Automação de pós-venda ao marcar `GANHO` (P1):** criar automaticamente um `Compromisso` (`ENTREGA`/`INSTALACAO`) na data de `entregaPrevista` + lembrete de revisão técnica/treinamento de 30 dias.
3. **Segmentação de Campanhas (P1):** aproveitar `culturas`, `areaHa`, `cidade`/`uf` e `frentes` já cadastrados no `Cliente` para campanhas segmentadas (ex.: DJI Agras T100 para fazendas grandes de soja antes do plantio) + botão de pausar/cancelar campanha.
4. **Financeiro Competência × Caixa para o Agro (P1):** separar vendas fechadas de recebimentos futuros (**Barter em sacas**, **Financiamento rural**, **Boleto safra**) com parcelas e status *Previsto / Recebido / Atrasado*.
5. **Proposta com preço unitário, alçada de desconto e PDF (P2):** tabela interna de preços, aprovação de desconto acima de X% por `GERENTE`/`ADMIN` e PDF profissional para envio no WhatsApp.
6. **Dados fiscais e localização da fazenda no Cliente (P2):** CPF/CNPJ, Inscrição Estadual de produtor rural e coordenadas/link de localização da fazenda para entrega e visita técnica.
7. **Upgrade de infraestrutura ao escalar (P2):** migrar API para plano *always-on* (~US$ 7/mês), trocar `Limitador` em memória por Redis ao rodar >1 réplica e otimizar `NavController.badges()` com queries `COUNT(*)` dedicadas.
