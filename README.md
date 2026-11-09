# Agrojem & Multigrãos — site, painel e API

Site único das duas marcas (Agrojem Gurguéia Vale / Agrojem Drones + Multigrãos Irrigação), Bom Jesus – PI, com painel para a loja cuidar de produtos, promoções e dados sozinha.

- **Quem usa o painel:** [`docs/manual-do-painel.md`](docs/manual-do-painel.md) (passo a passo em linguagem simples)
- **Detalhes da API:** [`api/README.md`](api/README.md)

## Visão geral

```
 Visitante ──► Site Next.js (src/) ──fetch com cache por tag (ISR)──► API Spring Boot (api/) ──► PostgreSQL 16
                  │   ▲                                                   │
                  │   └──── POST /api/revalidar (webhook após salvar) ────┘
                  │
 Equipe da loja ──► /admin (painel, mesmo app Next) ──proxy /api/v1/* com cookie httpOnly──► API
```

| Parte | Tecnologia | Onde |
|---|---|---|
| Site + painel | Next.js 15 (App Router), React 19, TypeScript strict, Tailwind v4, Zod | `src/` |
| API | Java 21, Spring Boot 3.5, JPA, Security (JWT em cookie), Flyway, springdoc | `api/` |
| Banco | PostgreSQL 16 (Docker em dev) | `api/docker-compose.yml` |
| Fotos | Disco local (dev) ou Cloudflare R2 (produção), sempre convertidas para WebP | `api/.../imagem/` |
| Testes | JUnit + Testcontainers (API), Playwright (E2E e comparação visual) | `api/src/test`, `e2e/` |

**Como os dados chegam ao site:** as páginas são estáticas (rápidas e boas para o Google). Quando alguém salva algo no painel, a API avisa o site (`/api/revalidar`) e só as páginas afetadas são refeitas. Se o aviso falhar, cada página se atualiza sozinha em até 1 hora. Se a API cair, o site continua no ar com a última versão. Sem `API_URL`, o site usa os dados de reserva de `src/lib/produtos.ts` e `src/lib/site.ts`.

## Rodar tudo localmente

Pré-requisitos: Node 20+, Java 21, Docker.

```bash
# 1. Banco + API (http://localhost:8080, documentação em /docs)
cd api
cp .env.example .env              # preencha ADMIN_EMAIL, ADMIN_SENHA, REVALIDATE_SECRET...
docker compose up -d postgres     # se a porta 5432 estiver ocupada: POSTGRES_PORTA=5433
./mvnw spring-boot:run

# 2. Site + painel (http://localhost:3000 e http://localhost:3000/admin)
cd ..
cp .env.example .env.local        # API_URL=http://localhost:8080 e o mesmo REVALIDATE_SECRET
npm install
npm run dev
```

O Flyway cria as tabelas e carrega o catálogo atual (32 produtos, 8 categorias, dados da loja). O primeiro administrador é criado com `ADMIN_EMAIL`/`ADMIN_SENHA`.

> Use TypeScript 5. Em máquina com antivírus que intercepta HTTPS, o Maven pode precisar de `MAVEN_OPTS="-Djavax.net.ssl.trustStoreType=Windows-ROOT"`.

### Variáveis de ambiente

| Site (`.env.local`) | Para quê |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Domínio público (canonical, sitemap, JSON-LD) |
| `API_URL` | Endereço da API; só o servidor do site usa |
| `REVALIDATE_SECRET` | Senha do webhook de atualização; igual à da API |
| `NEXT_PUBLIC_GA_ID` | ID do GA4; só carrega depois do aceite de cookies |

As da API estão comentadas em [`api/.env.example`](api/.env.example). Nenhum segredo vai para o navegador.

## Estrutura

```
src/
  app/
    page.tsx, drones/, irrigacao/, produtos/, produtos/[slug]/, promocoes/, marcas/, orcamento/, contato/
    admin/                    painel: Início (resumo), produtos, categorias, promoções, métricas, loja, usuários
      _componentes/           Painel (menu, avisos, confirmação), formulários, envio de foto
      _lib/                   cliente da API, tipos, validações (Zod com as mesmas regras da API)
    api/revalidar/            webhook que a API chama depois de salvar
    api/v1/[...caminho]/      proxy do painel para a API (mantém o cookie de sessão no mesmo domínio)
    sitemap.ts robots.ts manifest.ts
  middleware.ts               protege /admin (sem sessão → login) e marca o painel como noindex
  components/                 Cabeçalho, Rodapé, Catálogo, CardProduto, BannerCookies, RastreioWhatsApp…
  lib/
    api.ts                    busca na API com cache por tag e reserva quando a API não responde
    produtos.ts loja.ts promocoes.ts   dados do site (API ou reserva)
    whatsapp.ts               links wa.me e evento de clique
    metricas.ts               consentimento LGPD e registro de cliques
    seo.ts                    metadata + JSON-LD
api/                          ver api/README.md
e2e/                          Playwright: painel.spec.ts (fluxos) e sem-diferenca.spec.ts (visual/SEO)
docs/manual-do-painel.md      manual para a loja
specs/                        especificação e plano (Spec Kit)
```

## Regras de negócio principais

- **Produto nunca é apagado**, só desativado: mantém métricas e links antigos. Trocar o endereço (slug) redireciona o antigo com 308.
- **Promoção** vale entre início e fim (fuso da loja). Um job às 00:05 desativa as vencidas e atualiza o site. Enquanto vale, aparece em `/promocoes`, na faixa da home, no menu e como selo nos produtos.
- **Edição simultânea:** quem salva com uma versão antiga recebe aviso em vez de apagar o trabalho do outro.
- **Perfis:** ADMIN faz tudo; EDITOR não mexe em usuários nem nos dados da loja. Sempre existe pelo menos um ADMIN ativo.
- **Sessão:** 8 h, em cookie httpOnly. Desativar um usuário ou trocar a senha dele derruba os logins abertos na hora.
- **Cliques no WhatsApp** são contados sem nenhum dado pessoal (nem IP) e apagados após 400 dias. O GA4 só carrega com aceite.

## Comandos

```bash
npm run dev | build | start | lint
cd api && ./mvnw verify                                           # 21 testes de integração (precisa do Docker)
BASE_URL=http://localhost:3000 npx playwright test e2e/painel.spec.ts --project=desktop
BASE_URL=http://localhost:3000 npx playwright test e2e/sem-diferenca.spec.ts   # compara com os prints do site original
```

Os testes do painel criam e depois desativam um produto e uma promoção de teste. Se um teste parar no meio, desative o item "Kit Teste E2E…" ou "Oferta E2E…" no painel.

## SEO

- `metadata` por página (title, description, canonical, Open Graph), editável por produto no painel
- JSON-LD: `Store`, `Product`, `Offer` com `validThrough` (promoções), `FAQPage`, `BreadcrumbList`, `ItemList`
- `sitemap.xml` (inclui produtos novos), `robots.txt` (bloqueia `/admin`), `manifest.webmanifest`
- HTML gerado no servidor, imagens WebP em 3 tamanhos, `lang="pt-BR"`

## Antes de publicar

- [ ] Preencher os `PENDENTE`: domínio (`NEXT_PUBLIC_SITE_URL`, `SITE_URL`, `CORS_ORIGENS`), ID do GA4, horário, cidades atendidas e coordenadas da loja
- [ ] Gerar segredos próprios (`openssl rand -hex 32`) para `JWT_SEGREDO`, `REVALIDATE_SECRET` e `IP_SEGREDO`. A API não sobe em produção com os de exemplo
- [ ] Senha forte do primeiro administrador (10+ caracteres) e remover usuários de teste
- [ ] Decidir a hospedagem: site (Vercel ou Node), API + Postgres (com backup diário) e bucket R2 para as fotos
- [ ] Rate limit de login em memória: com mais de uma instância da API, trocar por Redis
- [ ] Logo oficial em SVG e fotos reais em alta
- [ ] Google Search Console e Perfil da Empresa com o mesmo endereço e telefone
