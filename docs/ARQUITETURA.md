# Arquitetura

> Documento vivo. Quando uma mudança altera um diagrama, uma tabela ou um limite descrito aqui, atualize no mesmo PR.
> As decisões e o porquê de cada uma ficam em [DECISOES.md](DECISOES.md).

## Sumário

1. [Contexto](#1-contexto)
2. [Requisitos que moldam a arquitetura](#2-requisitos-que-moldam-a-arquitetura)
3. [Containers](#3-containers)
4. [Implantação](#4-implantação)
5. [Pilha](#5-pilha)
6. [Módulos da API](#6-módulos-da-api)
7. [Front-end](#7-front-end)
8. [Modelo de dados](#8-modelo-de-dados)
9. [Fluxos principais](#9-fluxos-principais)
10. [Tarefas agendadas](#10-tarefas-agendadas)
11. [Resiliência e concorrência](#11-resiliência-e-concorrência)
12. [Segurança e perfis (RBAC)](#12-segurança-e-perfis-rbac)
13. [LGPD](#13-lgpd)
14. [Observabilidade](#14-observabilidade)
15. [Escalabilidade e limites conhecidos](#15-escalabilidade-e-limites-conhecidos)

---

## 1. Contexto

```mermaid
flowchart TB
    produtor(["Produtor rural / visitante<br/>navega no catálogo, pede orçamento"])
    admin(["ADMIN<br/>tudo"])
    gerente(["GERENTE<br/>CRM, campanhas, catálogo"])
    vendedor(["VENDEDOR<br/>carteira, funil, agenda, chat"])
    financeiro(["FINANCEIRO<br/>financeiro e relatórios"])
    editor(["EDITOR<br/>catálogo e promoções"])

    sistema["Agrojem & Multigrãos<br/>(site + painel CRM + API)"]

    whatsapp["WhatsApp<br/>via Evolution API"]
    google["Google<br/>(busca, GA4 com consentimento)"]

    produtor --> sistema
    produtor <--> whatsapp
    admin & gerente & vendedor & financeiro & editor --> sistema
    whatsapp <--> sistema
    sistema -.-> google
```

## 2. Requisitos que moldam a arquitetura

| Requisito | Efeito na arquitetura |
|---|---|
| O site precisa ser rápido e bem ranqueado no Google | Páginas estáticas no servidor (ISR) com revalidação sob demanda por tag ([ADR-001](DECISOES.md#adr-001-site-estático-com-revalidação-sob-demanda)) |
| O site não pode cair se a API cair | Cache do Next serve a última versão; sem `API_URL`, dados de reserva no código |
| A loja altera produtos e promoções sozinha | Painel `/admin` no mesmo app, webhook de revalidação depois de salvar |
| Vendedor só vê a própria carteira | Isolamento por carteira e frente nos serviços, não só na tela (anti-IDOR) |
| Duas pessoas podem editar a mesma coisa | Trava otimista (`@Version`) com 409 |
| Custo de infraestrutura baixo | Neon e Vercel grátis, R2, otimizações de cold start e de cota do banco ([ADR-005](DECISOES.md#adr-005-custo-baixo-com-cold-start-controlado)) |
| LGPD | Consentimento para campanhas, opt-out por SAIR, cliques anônimos, retenção e anonimização automáticas |

## 3. Containers

```mermaid
flowchart LR
    subgraph navegador["Navegador"]
        pub["Site público"]
        painel["Painel /admin"]
    end

    subgraph next["Next.js 15 (Vercel)"]
        mw["middleware.ts<br/>protege /admin, noindex"]
        pages["Páginas ISR<br/>cache por tag"]
        proxy["/api/v1/[...caminho]<br/>proxy com cookie"]
        reval["/api/revalidar"]
        saude["/api/saude<br/>aquecimento"]
    end

    subgraph spring["API Spring Boot (Render)"]
        sec["Spring Security<br/>JWT em cookie + perfis"]
        rest["Controllers /v1"]
        svc["Serviços<br/>(catálogo, CRM, campanha, financeiro)"]
        jobs["@Scheduled<br/>promoções, retenção, campanhas"]
    end

    pg[("PostgreSQL 16 (Neon)")]
    r2[("Cloudflare R2")]
    evo["Evolution API"]

    pub --> pages
    painel --> mw --> proxy
    pages -->|"fetch com tags produtos, promocoes, loja"| rest
    proxy -->|"cookie agrojem_sessao"| sec --> rest --> svc
    svc --> pg
    svc --> r2
    svc -->|"ConteudoAlterado AFTER_COMMIT"| reval
    reval -->|revalidateTag| pages
    evo -->|"webhook MESSAGES_UPSERT"| rest
    svc -->|envio| evo
    jobs --> svc
    saude --> rest
```

- **Autoridade no servidor.** O painel esconde botões e abas para facilitar o uso, mas toda regra de acesso, transição de funil, carteira e validação é imposta na API (Spring Security, serviços e `CHECK` no banco).
- **Mesmas validações nos dois lados.** O painel valida com Zod usando as mesmas regras da API, só para dar retorno rápido; a API valida de novo.

## 4. Implantação

```mermaid
flowchart TB
    gh["GitHub marcos17f/Agrojem<br/>branch main"]
    ci["GitHub Actions<br/>API + site + E2E"]

    subgraph prod["Produção"]
        vercel["Vercel<br/>agrojemmultigraos.com.br"]
        render["Render agrojem-api<br/>Docker, Virginia"]
        neon[("Neon<br/>AWS us-east-1")]
        r2[("R2 agrojem-fotos<br/>URL pública")]
    end

    evo["Evolution API<br/>evolution.abase89.com.br"]
    cron["cron-job.org<br/>GET /v1/ping"]

    gh --> ci
    gh -->|"push main"| vercel
    gh -->|"push main com mudança em api/"| render
    vercel --> render --> neon
    render --> r2
    render <--> evo
    cron -.->|"keep-alive (plano grátis)"| render
```

| Peça | Serviço | Detalhe |
|---|---|---|
| Site e painel | Vercel | `maxDuration = 60` nas rotas que falam com a API; `NAO_INDEXAR=1` só em homologação |
| API | Render, Docker (`api/Dockerfile`), região Virginia | `render.yaml` declara o plano **starter** (sempre ligado) e health check em `/actuator/health`: a versão nova só entra no ar depois de saudável |
| Banco | Neon PostgreSQL, mesma região | Hikari com `minimum-idle: 0` para o banco poder suspender quando ocioso |
| Fotos | Cloudflare R2 (S3) | Bucket `agrojem-fotos`, servido pela URL pública; em dev, pasta local |
| WhatsApp | Evolution API própria | Instância compartilhada com outros projetos |
| Keep-alive | cron-job.org | Só necessário se a API estiver no plano grátis ([ADR-005](DECISOES.md#adr-005-custo-baixo-com-cold-start-controlado)) |

## 5. Pilha

| Camada | Tecnologia | Por quê |
|---|---|---|
| Site + painel | Next.js 15 (App Router), React 19, TypeScript strict, Tailwind v4, Zod, Lucide | SSR/ISR para SEO e painel no mesmo deploy |
| API | Java 21, Spring Boot 3.5, Data JPA, Security, Validation, springdoc | Tipagem forte, transações, ecossistema maduro |
| Autenticação | JWT HMAC-SHA256 (8 h) em cookie `HttpOnly` | Sem token no JavaScript ([ADR-003](DECISOES.md#adr-003-jwt-em-cookie-com-conferência-no-banco)) |
| Banco | PostgreSQL 16; Flyway V1–V16 | `CHECK`, travas, ON CONFLICT |
| Fotos | WebP em 640/1080/1920 px; R2 com `S3Client` criado sob demanda | Leve no site, não pesa no boot |
| Testes | JUnit 5 + Testcontainers, `node --test`, Playwright | Integração contra PostgreSQL real |

**Memória e boot (plano fraco).** JAR extraído no `Dockerfile`; `JAVA_TOOL_OPTIONS` com `MaxRAMPercentage=70`, `SerialGC`, `TieredStopAtLevel=1` e IPv4; `JPA_DDL_AUTO=none` (o Flyway cuida do schema); Swagger desligado em produção.

## 6. Módulos da API

Pacote base: `br.com.agrojem.api`.

| Pacote | Responsabilidade |
|---|---|
| `auth` | Login, sessão, `SegurancaConfig` (perfis por rota), primeiro administrador (`AdminInicial`) |
| `comum` | Configuração validada (`AppProps`), limites de tentativa (`Limitador`) e de corpo (`LimiteCorpo`), revalidação do site, slugs, tratamento de erros, `/v1/ping` |
| `produto`, `categoria`, `promocao`, `loja` | Catálogo, endereços antigos (308), promoções com virada diária, dados da loja |
| `imagem` | Upload, conversão para WebP, armazenamento local ou R2 |
| `evento` | Cliques no WhatsApp (anônimos), métricas e CSV, retenção de 400 dias |
| `usuario` | Usuários, perfis e frentes, garantia de sempre haver um ADMIN |
| `crm` | Clientes e carteira, pedidos do site, orçamentos e funil, agenda, lembretes, conversas e webhook do WhatsApp, campanhas, financeiro, configuração do CRM, badges do menu, retenção |

```mermaid
flowchart LR
    PedidoController --> PedidoService --> OrcamentoService
    WhatsappWebhookController --> ConversaService --> OrcamentoService
    ConversaService --> ClienteService
    OrcamentoService --> Funil
    CampanhaService --> EvolutionService
    ConversaService --> EvolutionService
    OrcamentoService --> EvolutionService
    FinanceiroService --> OrcamentoRepository
    ProdutoService & PromocaoService & LojaController -->|ConteudoAlterado| Revalidacao
```

## 7. Front-end

| Caminho | Papel |
|---|---|
| `src/app/page.tsx`, `drones/`, `irrigacao/`, `produtos/`, `promocoes/`, `marcas/`, `orcamento/`, `contato/`, `privacidade/` | Site público |
| `src/app/admin/` | Painel: início, produtos, categorias, promoções, funil, clientes, agenda, conversas, lembretes, campanhas, financeiro, relatórios, métricas, loja, usuários, configurações |
| `src/app/admin/_lib/` | Cliente da API, tipos, validações Zod, configuração do menu por perfil (`nav.config`) |
| `src/app/api/v1/[...caminho]/` | Proxy do painel para a API ([ADR-002](DECISOES.md#adr-002-proxy-do-painel-com-cookie-no-mesmo-domínio)) |
| `src/app/api/revalidar/` | Webhook que a API chama depois de salvar (confere `x-revalidate-secret`) |
| `src/app/api/saude/` | Acorda API e banco enquanto a pessoa digita no login ou no orçamento |
| `src/middleware.ts` | `/admin` sem cookie vai para o login; painel com `noindex` e `no-store` |
| `src/lib/api.ts` | Busca na API com cache por tag e dados de reserva se a API não responder |
| `src/lib/seo.ts`, `sitemap.ts`, `robots.ts` | Metadata, JSON-LD, sitemap e robots |

**Badges do menu.** O painel consulta `/v1/admin/nav/badges` a cada 60 s **só com a aba visível**: um painel esquecido aberto mantinha a API e o Neon acordados 24 h.

## 8. Modelo de dados

16 migrações (`V1` a `V16`).

```mermaid
erDiagram
    CATEGORIA ||--o{ PRODUTO : classifica
    PRODUTO ||--o{ PRODUTO_FOTO : tem
    PRODUTO ||--o{ PRODUTO_SLUG_ANTIGO : redireciona
    PROMOCAO ||--o{ PROMOCAO_PRODUTO : aplica
    PRODUTO ||--o{ PROMOCAO_PRODUTO : participa

    USUARIO ||--o{ USUARIO_FRENTE : atende
    USUARIO ||--o{ CLIENTE : carteira
    CLIENTE ||--o{ CARTEIRA_TRANSFERENCIA : historico
    CLIENTE ||--o{ PEDIDO_SITE : faz
    CLIENTE ||--o{ ORCAMENTO : recebe
    ORCAMENTO ||--o{ ORCAMENTO_ITEM : contem
    ORCAMENTO ||--o{ ORCAMENTO_EVENTO : historico
    CLIENTE ||--o{ MENSAGEM_WHATSAPP : conversa
    CLIENTE ||--o{ COMPROMISSO : agenda
    CAMPANHA ||--o{ CAMPANHA_DESTINATARIO : envia
    CLIENTE ||--o{ CAMPANHA_DESTINATARIO : recebe
```

| Área | Tabelas |
|---|---|
| Catálogo | `categoria`, `produto`, `produto_foto`, `produto_slug_antigo`, `promocao`, `promocao_produto`, `loja` |
| Acesso | `usuario` (perfil com `CHECK`), `usuario_frente` |
| CRM | `cliente`, `carteira_transferencia`, `pedido_site`, `orcamento`, `orcamento_item`, `orcamento_evento`, `compromisso`, `configuracao_crm` |
| WhatsApp e marketing | `mensagem_whatsapp` (única por `wa_id`), `campanha`, `campanha_destinatario`, `evento_clique` |
| Financeiro | `lancamento` |

**O banco como última barreira:** e-mail único sem diferenciar maiúsculas; WhatsApp sempre `55 + DDD + número` com `CHECK`; promoção com `CHECK (fim >= inicio)`; perfis válidos com `CHECK`; índices do CRM (V15).

## 9. Fluxos principais

### 9.1 Publicar uma alteração no site

```mermaid
sequenceDiagram
    autonumber
    participant P as Painel
    participant X as Proxy Next
    participant A as API
    participant DB as PostgreSQL
    participant R as Revalidacao (@Async)
    participant S as Next /api/revalidar
    participant V as Visitante

    P->>X: PUT /api/v1/admin/produtos/{id} (versão aberta)
    X->>A: encaminha com o cookie
    A->>DB: UPDATE ... WHERE versao = ?
    alt versão antiga
        A-->>P: 409 (outra pessoa salvou antes)
    else ok
        A->>A: publica ConteudoAlterado(tags)
        A-->>P: 200
        Note over A,R: só depois do COMMIT
        R->>S: POST /api/revalidar (x-revalidate-secret, tags)
        S->>S: revalidateTag produtos
        Note over R,S: 3 tentativas. Se falhar, o ISR refaz em até 1 h
    end
    V->>S: GET /produtos/slug
    S-->>V: página nova (gerada uma vez, servida do cache)
```

### 9.2 Pedido de orçamento pelo site

```mermaid
sequenceDiagram
    autonumber
    participant V as Visitante
    participant S as Site (/orcamento)
    participant A as PedidoService
    participant O as OrcamentoService
    participant DB as PostgreSQL

    V->>S: carrinho + nome + WhatsApp
    S->>A: POST /v1/orcamentos
    A->>A: honeypot "empresa" preenchido? descarta
    A->>A: limite 10/h por IP e 5/h por número
    A->>A: mesmo carrinho em 2 min? devolve o mesmo pedido (SHA-256)
    A->>DB: cliente por WhatsApp (normalizado)
    A->>O: 1 orçamento por frente (DRONES, IRRIGACAO, GURGUEIA)
    O->>DB: dono da carteira (ativo e da frente) ou fila aberta da frente
    A-->>S: número do pedido + itens recusados
    S-->>V: abre o WhatsApp com a mensagem pronta
```

### 9.3 Mensagem recebida no WhatsApp

```mermaid
flowchart TD
    wh["POST /v1/publico/whatsapp/webhook"] --> auth{"apikey e instância<br/>batem? (tempo constante)"}
    auth -->|não| rec["Recusa e registra no log"]
    auth -->|sim| ev{"evento<br/>MESSAGES_UPSERT?"}
    ev -->|não| fim["Ignora"]
    ev -->|sim| ext["Extrai número, nome, texto, wa_id<br/>(ignora grupo, status e não-texto)"]
    ext --> trava["Trava o número<br/>(evita cliente duplicado)"]
    trava --> loja{"Enviada pela loja<br/>(celular ou WhatsApp Web)?"}
    loja -->|sim| saida["Grava como saída<br/>(só se já for cliente)"]
    loja -->|não| conhecido{"Já é cliente ou<br/>pede orçamento?"}
    conhecido -->|não| ign["Ignora (conversa pessoal ou spam)"]
    conhecido -->|sim| grava["Grava a mensagem<br/>(idempotente por wa_id)"]
    grava --> sair{"SAIR / PARE / STOP?"}
    sair -->|sim| opt["Tira o consentimento de campanhas"]
    grava --> pede{"Pede orçamento?"}
    pede -->|sim| orc["Abre orçamento na frente certa<br/>(drone → DRONES, irrigação → IRRIGACAO, resto → GURGUEIA)"]
```

### 9.4 Funil de orçamentos

```mermaid
stateDiagram-v2
    [*] --> NOVO: site, WhatsApp ou cadastro manual
    NOVO --> EM_ATENDIMENTO: vendedor assume
    EM_ATENDIMENTO --> PROPOSTA_ENVIADA: valor + proposta
    PROPOSTA_ENVIADA --> NEGOCIACAO
    NEGOCIACAO --> GANHO
    PROPOSTA_ENVIADA --> GANHO: aceite direto
    NOVO --> PERDIDO: motivo obrigatório
    EM_ATENDIMENTO --> PERDIDO
    PROPOSTA_ENVIADA --> PERDIDO
    NEGOCIACAO --> PERDIDO
    NEGOCIACAO --> PROPOSTA_ENVIADA: voltar
    PROPOSTA_ENVIADA --> EM_ATENDIMENTO: voltar
    EM_ATENDIMENTO --> NOVO: voltar (devolve para a fila)
    state reabrir <<choice>>
    GANHO --> reabrir: reabrir (justificativa)
    PERDIDO --> reabrir: reabrir (justificativa)
    reabrir --> NOVO: status de antes de fechar
    reabrir --> EM_ATENDIMENTO
    reabrir --> PROPOSTA_ENVIADA
    reabrir --> NEGOCIACAO
```

Regras em `crm/Funil.java`. Qualquer outra transição responde 409. **Reabrir** é só do administrador (`ADMIN`/`GERENTE`): o orçamento volta ao status que tinha antes de fechar (ou NOVO), e valor, pagamento e motivo de perda são limpos. Voltar de EM_ATENDIMENTO para NOVO devolve o orçamento para a fila da frente. Valor e validade só mudam com a proposta enviada ou em negociação. Motivos de perda: preço, prazo, concorrente, sem resposta, sem crédito, desistiu, outro. Cada transição grava um `orcamento_evento`.

### 9.5 Login

```mermaid
sequenceDiagram
    autonumber
    participant N as Navegador
    participant X as Proxy Next
    participant A as AuthController
    participant L as Limitador
    participant DB as PostgreSQL

    N->>X: abre /admin/login (dispara /api/saude em background)
    N->>X: POST /api/v1/auth/login
    X->>A: encaminha
    A->>L: 5 tentativas / 15 min por HMAC do IP
    A->>DB: usuário por e-mail
    Note over A: e-mail inexistente compara com HASH_FALSO (mesmo tempo)
    A-->>N: Set-Cookie agrojem_sessao (JWT 8 h, HttpOnly, Secure, Lax) + sessão
    N->>X: chamadas seguintes
    X->>A: FiltroJWT confere perfil, ativo e sessao_desde no banco
```

Trocar a senha ou desativar o usuário derruba as sessões abertas na requisição seguinte.

### 9.6 Campanha de WhatsApp

```mermaid
flowchart LR
    cria["ADMIN/GERENTE cria campanha"] --> fila["Destinatários: clientes com<br/>aceita promoções e não arquivados"]
    fila --> job["Agendador a cada 5 s<br/>(não consulta o banco sem campanha ENVIANDO)"]
    job --> exp{"Dentro do expediente<br/>e abaixo do teto do dia?"}
    exp -->|não| espera["Espera o próximo horário útil"]
    exp -->|sim| reserva["Reserva 1 destinatário<br/>(transação curta)"]
    reserva --> envia["Envia pela Evolution<br/>{nome} + instrução SAIR"]
    envia --> chat["Grava no chat do cliente"]
    chat --> intervalo["Intervalo sorteado de 15 a 35 s"]
```

## 10. Tarefas agendadas

Fuso `America/Fortaleza`. Os diários ficam no começo do horário comercial, quando a API está acordada.

| Tarefa | Classe | Quando | O que faz |
|---|---|---|---|
| Campanhas | `CampanhaService.rodar` | a cada 5 s | Envia um destinatário por ciclo (ver 9.6) |
| Virada das promoções | `PromocaoService.virarODia` | 07:10 | Desativa as vencidas e revalida o site |
| Retenção de cliques | `RetencaoCliques.apagarAntigos` | 07:20 | Apaga cliques com mais de 400 dias |
| Retenção do CRM | `RetencaoCrm.aplicar` | 07:30 | Anonimiza contatos frios do site (ver §13) |
| Limpeza do limitador | `Limitador` | a cada hora | Esquece contagens antigas |

## 11. Resiliência e concorrência

| Risco | Defesa |
|---|---|
| API fora do ar | Site serve a última versão do cache; sem `API_URL`, dados de reserva |
| Webhook de revalidação falha | 3 tentativas; ISR refaz a página em até 1 h |
| Cold start (plano fraco) | `/api/saude` aquece no login e no orçamento; 1 nova tentativa automática no login; proxy responde 503 amigável depois de 55 s |
| Duas pessoas editam o mesmo registro | `@Version` em produto, promoção, loja, cliente, orçamento e configuração do CRM → 409 |
| Dois pedidos removem o último ADMIN | `SELECT ... FOR UPDATE` em `travarAdminsAtivos()` |
| Mensagens simultâneas do mesmo número | Trava por WhatsApp; gravação com `ON CONFLICT wa_id` |
| Eco da mensagem que o próprio sistema enviou | Reconhecido pelo id e por uma janela de tempo |
| Clique duplo no pedido | Assinatura SHA-256 do carrinho em 2 min |
| Envio pela Evolution dentro de transação | Chamadas HTTP fora da transação (protege o pool de 5 conexões) |
| Deploy derruba webhook | Health check: a versão antiga atende até a nova ficar saudável |
| Configuração insegura em produção | Com `SITE_URL` em `https://`, a API não sobe com segredos de exemplo ou com menos de 32 caracteres |

## 12. Segurança e perfis (RBAC)

### Camadas

1. **Borda (`src/middleware.ts`):** `/admin/**` sem cookie vai para o login; `noindex` e `no-store` no painel.
2. **API (`auth/SegurancaConfig.java`):** perfis por rota; a última regra nega tudo o que não foi liberado (`denyAll`).
3. **Serviços (anti-IDOR):** `ClienteService`, `OrcamentoService`, `ConversaService` e `AgendaService` conferem carteira (`vendedor_id`), frente e perfil.
4. **Banco:** `CHECK`, unicidade e travas.

| Controle | Detalhe |
|---|---|
| Senhas | BCrypt custo 12; `HASH_FALSO` contra enumeração por tempo |
| Limites | Login 5 / 15 min por HMAC do IP; cliques 20 / min; pedidos 10 / h por IP e 5 / h por número; honeypot `empresa` |
| Corpo | 64 KB nas rotas públicas; 256 KB no webhook do WhatsApp (inclusive chunked) |
| Webhook | Exige `EVOLUTION_API_KEY` e `EVOLUTION_INSTANCE` não vazias; comparação em tempo constante |
| Privacidade de IP | Só o HMAC do IP (`IP_SEGREDO`) é usado nos limites; cliques não guardam IP |
| Swagger | Desligado em produção |

### Perfis × módulos

| Módulo | ADMIN | GERENTE | VENDEDOR | FINANCEIRO | EDITOR |
|---|---|---|---|---|---|
| Funil | Todos + redistribuir/reabrir | Todos + redistribuir/reabrir | Sua carteira + fila das suas frentes | — | — |
| Clientes e carteira | Todos + transferir/arquivar | Todos + transferir/arquivar | Sua carteira + sem dono | — | — |
| Agenda | Todos + agendar para a equipe | Todos + agendar para a equipe | Os seus | — | — |
| Conversas | Todas | Todas | Carteira + sem dono | — | — |
| Campanhas | ✔ | ✔ | — | — | — |
| Produtos, categorias, promoções | ✔ | ✔ | Leitura | — | ✔ |
| Financeiro | ✔ | — | — | ✔ | — |
| Métricas e relatórios | ✔ | ✔ | — | ✔ | ✔ |
| Loja, usuários, WhatsApp, configuração do CRM | ✔ | — | — | — | — |

Sempre existe pelo menos um `ADMIN` ativo.

## 13. LGPD

- **Campanhas só com consentimento** (`aceitaPromocoes`); toda mensagem leva a instrução de saída; SAIR, PARE ou STOP tiram o consentimento pelo webhook.
- **Cliques anônimos:** nenhum dado pessoal nem IP; apagados depois de 400 dias.
- **Minimização:** quem só deixou um pedido no site, nunca comprou, não aceitou promoções, não tem vendedor e ficou parado por `retencaoMeses` é **anonimizado**; os orçamentos são arquivados e os números agregados continuam contando.
- **GA4 só com aceite** do banner de cookies.
- **Desconectar o WhatsApp** apaga o histórico do chat e o cache de fotos, mantendo clientes e orçamentos.
- Política em `/privacidade`.

## 14. Observabilidade

| Sinal | Onde |
|---|---|
| Processo no ar | `/actuator/health` (health check do Render) e `/v1/ping` (sem banco) |
| Revalidação do site | Log `Revalidação do site falhou` no Render |
| Webhook recusado | Log `Webhook WhatsApp recusado` |
| Uso do painel | `POST /v1/admin/nav/telemetria` |
| Métricas de negócio | `/admin/metricas` e `/admin/relatorios` (CSV) |
| Testes de regressão visual | `e2e/sem-diferenca.spec.ts` |

## 15. Escalabilidade e limites conhecidos

| Ponto | Hoje | Com mais de uma instância |
|---|---|---|
| `Limitador` (login, cliques, pedidos) | Em memória | Redis |
| Flag de campanha ativa | `AtomicBoolean` em memória | Trava no banco ou ShedLock |
| Agendadores | Rodam em toda instância | ShedLock |
| Cache de fotos de perfil | Em memória (6 h) | Cache compartilhado |

Outros limites:
- **Mídia no WhatsApp:** mensagens sem texto (áudio, foto, documento) são ignoradas. É o item P0 do roadmap ([OPERACAO.md](OPERACAO.md#11-roadmap)).
- **Palavras que abrem orçamento** e a classificação de frente estão fixas no código (`ConversaService`).
- **Badges do menu** fazem várias contagens por chamada; com volume alto, trocar por `COUNT(*)` dedicados.
