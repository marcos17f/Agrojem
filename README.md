# Agrojem & Multigrãos — site, painel CRM e API

Site único das duas marcas (Agrojem Gurguéia Vale / Agrojem Drones + Multigrãos Irrigação), de Bom Jesus-PI, com um painel CRM para a loja cuidar do catálogo, das promoções, do funil de orçamentos, do WhatsApp, das campanhas e do financeiro.

| Área | O que cobre |
|---|---|
| **Site público** | Catálogo de drones, irrigação e loja geral, promoções, marcas, carrinho de orçamento que abre o WhatsApp, SEO completo |
| **Catálogo** | Produtos, categorias, fotos (WebP em 3 tamanhos), promoções com data, publicação imediata no site |
| **CRM** | Funil de orçamentos por frente (Drones, Irrigação, Gurguéia), carteira de clientes por vendedor, agenda, lembretes e chat do WhatsApp |
| **Marketing** | Campanhas de WhatsApp com consentimento (LGPD), métricas de cliques |
| **Gestão** | Financeiro (DRE do mês), relatórios, usuários com 5 perfis |

## Visão do sistema

```mermaid
flowchart LR
    visitante(["Produtor / visitante"])
    equipe(["Equipe da loja<br/>5 perfis"])

    subgraph vercel["Vercel"]
        site["Site + painel /admin<br/>Next.js 15"]
    end

    subgraph render["Render"]
        api["API<br/>Spring Boot 3.5 · Java 21"]
    end

    neon[("Neon<br/>PostgreSQL 16")]
    r2[("Cloudflare R2<br/>fotos WebP")]
    evo["Evolution API<br/>(WhatsApp)"]

    visitante -->|HTTPS| site
    equipe -->|HTTPS /admin| site
    site -->|"ISR + proxy /api/v1/*"| api
    api -->|"webhook /api/revalidar"| site
    api --> neon
    api --> r2
    visitante <-->|mensagens| evo
    evo -->|webhook| api
    api -->|envio| evo
```

Os detalhes (containers, sequências, modelo de dados e decisões) estão em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Estrutura do repositório

```
├── src/                Next.js 15 · React 19 · TypeScript strict · Tailwind v4 · Zod
│   ├── app/            site público, /admin (painel) e rotas internas (/api/v1 proxy, /api/revalidar, /api/saude)
│   ├── components/     componentes do site
│   └── lib/            acesso à API com cache por tag, dados de reserva, SEO, WhatsApp, métricas
├── api/                Spring Boot 3.5 · Java 21 · PostgreSQL 16 · Flyway (V1–V16) · JWT em cookie
├── e2e/                Playwright: fluxos do painel e comparação visual
├── docs/               documentação (abaixo)
├── specs/              especificações (Spec Kit)
├── .github/workflows/  CI: API, site e ponta a ponta
└── render.yaml         blueprint da API no Render
```

## Documentação

| Documento | Para quem | Conteúdo |
|---|---|---|
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Dev | Contexto, containers, implantação, módulos, modelo de dados, sequências, funil, tarefas agendadas, resiliência, segurança (RBAC), LGPD e limites |
| [docs/DECISOES.md](docs/DECISOES.md) | Dev | Registro de decisões de arquitetura (ADR) |
| [docs/API.md](docs/API.md) | Dev | Todas as rotas, com o perfil exigido |
| [docs/OPERACAO.md](docs/OPERACAO.md) | Dev e operação | Ambientes, variáveis, deploy, CI, backup, monitoramento, runbook de incidentes e roadmap |
| [docs/CONTRIBUINDO.md](docs/CONTRIBUINDO.md) | Dev | Fluxo de branches, padrão de commit, checklist de PR e receitas |
| [docs/manual-do-painel.md](docs/manual-do-painel.md) | Loja | Passo a passo do painel em linguagem simples |
| [api/README.md](api/README.md) | Dev | Resumo da API e regras de consistência |

## Início rápido

Pré-requisitos: Node 20+, Java 21, Docker.

```bash
# 1. Banco + API (http://localhost:8080, Swagger em /docs)
cd api
cp .env.example .env              # preencha ADMIN_EMAIL, ADMIN_SENHA, REVALIDATE_SECRET...
docker compose up -d postgres     # porta 5432 ocupada? POSTGRES_PORTA=5433
./mvnw spring-boot:run

# 2. Site + painel (http://localhost:3000 e /admin)
cd ..
cp .env.example .env.local        # API_URL=http://localhost:8080 e o mesmo REVALIDATE_SECRET
npm install
npm run dev
```

O Flyway cria as tabelas e carrega o catálogo inicial (32 produtos, 8 categorias, dados da loja). O primeiro administrador é criado com `ADMIN_EMAIL`/`ADMIN_SENHA`. **Sem `API_URL`, o site roda sozinho** com os dados de reserva de `src/lib/produtos.ts` e `src/lib/site.ts`.

## Testes

```bash
cd api && ./mvnw verify    # ~108 testes: unitários + integração com PostgreSQL real (Testcontainers, precisa do Docker)
npm test                   # unitários do painel (node --test)
npm run lint && npx tsc --noEmit && npm run build
BASE_URL=http://localhost:3000 npx playwright test e2e/painel.spec.ts --project=desktop
```

O CI roda tudo isso em todo push e pull request, inclusive o ponta a ponta com banco zerado.

## Ambientes

| | Dev | Homologação | Produção |
|---|---|---|---|
| Site | `localhost:3000` | domínio próprio com `NAO_INDEXAR=1` | `agrojemmultigraos.com.br` (Vercel) |
| API | local | instância própria | Render `agrojem-api` |
| Banco | Docker | banco próprio | Neon |
| Fotos | pasta local | bucket R2 separado | bucket R2 `agrojem-fotos` |

Fluxo: branch → PR com CI verde → homologação → `main` (produção). Ver [docs/CONTRIBUINDO.md](docs/CONTRIBUINDO.md).

## Para quem avalia o projeto

- **Arquitetura:** site estático com revalidação sob demanda, API com autoridade total sobre as regras e defesa em profundidade ([ARQUITETURA.md](docs/ARQUITETURA.md)).
- **Decisões e trade-offs:** [DECISOES.md](docs/DECISOES.md).
- **Qualidade:** testes de integração contra PostgreSQL real, ponta a ponta no CI, trava otimista, isolamento por carteira (anti-IDOR) testado.
- **Operação:** runbook, custos do plano grátis e roadmap em [OPERACAO.md](docs/OPERACAO.md).
