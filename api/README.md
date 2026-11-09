# API — Agrojem & Multigrãos

Java 21 · Spring Boot 3.5 · PostgreSQL 16 · Flyway · springdoc (documentação em `/docs`).

## Rodar em desenvolvimento

```bash
cp .env.example .env              # preencha ADMIN_EMAIL/ADMIN_SENHA, REVALIDATE_SECRET...
docker compose up -d postgres     # POSTGRES_PORTA=5433 se a 5432 já estiver em uso
./mvnw spring-boot:run            # http://localhost:8080  (Swagger: /docs)
```

O Flyway cria as tabelas e carrega o seed: os 32 produtos, as 8 categorias e os dados da loja do site. O primeiro administrador é criado com `ADMIN_EMAIL`/`ADMIN_SENHA` se ainda não houver nenhum usuário.

No site (pasta raiz), crie `.env.local` com `API_URL=http://localhost:8080` e o mesmo `REVALIDATE_SECRET`.

## Testes

```bash
./mvnw verify   # testes de integração com Testcontainers (precisa do Docker)
```

E2E do site, com site e API rodando:

```bash
BASE_URL=http://localhost:3000 npx playwright test e2e/painel.spec.ts --project=desktop
BASE_URL=http://localhost:3000 npx playwright test e2e/sem-diferenca.spec.ts   # compara com os prints do site antigo
```

## Endpoints

- Públicos: `GET /v1/produtos`, `/v1/produtos/{slug}`, `/v1/categorias`, `/v1/promocoes/ativas`, `/v1/loja` · `POST /v1/eventos/clique-whatsapp`
- Sessão: `POST /v1/auth/login`, `/v1/auth/logout` · `GET /v1/auth/eu`
- Painel (`/v1/admin/**`, cookie de sessão): produtos, categorias, promoções, imagens, métricas (+ `.csv`); loja e usuários só ADMIN

## Produção

- `IMAGENS_ARMAZENAMENTO=r2` com as credenciais do Cloudflare R2 e `IMAGENS_URL_PUBLICA` apontando para o domínio público do bucket.
- `SITE_URL` é o domínio do site: depois de cada alteração, a API chama `POST {SITE_URL}/api/revalidar/`.
- Rate limit em memória: com mais de uma instância da API, trocar por Redis.
- Em máquina com antivírus que intercepta HTTPS, o Maven pode precisar de `MAVEN_OPTS="-Djavax.net.ssl.trustStoreType=Windows-ROOT"`.
