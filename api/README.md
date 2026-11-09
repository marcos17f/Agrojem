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

- Públicos: `GET /v1/produtos`, `/v1/produtos/{slug}`, `/v1/categorias`, `/v1/promocoes/ativas`, `/v1/loja`, `/v1/redirecionamentos/produtos` · `POST /v1/eventos/clique-whatsapp`
- Sessão: `POST /v1/auth/login`, `/v1/auth/logout` · `GET /v1/auth/eu`
- Painel (`/v1/admin/**`, cookie de sessão): produtos, categorias, promoções, imagens, métricas (+ `.csv`); loja e usuários só ADMIN

## Regras de consistência (não remover sem pensar)

- **Trava otimista** (`versao` em produto, promoção e loja): o painel manda a versão que abriu; se outra pessoa salvou antes, a API responde 409 em vez de sobrescrever.
- **Endereço antigo de produto** (`produto_slug_antigo`): trocar o slug no painel grava o antigo; o site redireciona 308 (`GET /v1/redirecionamentos/produtos`). Produto nunca é apagado, só desativado.
- **Sessões**: trocar a senha de alguém invalida os logins abertos dessa pessoa (`usuario.sessao_desde`). Perfil e "ativo" são lidos do banco a cada requisição.
- **Último administrador**: a checagem trava as linhas (`SELECT ... FOR UPDATE`), então nunca sobra zero ADMIN, nem com dois pedidos ao mesmo tempo.
- **Banco como última barreira**: e-mail único sem diferenciar maiúsculas, formato do WhatsApp com `CHECK`, datas de promoção com `CHECK (fim >= inicio)`.
- **Cliques** são apagados após 400 dias (job às 03:15), por minimização da LGPD.
- **Site sempre atualizado**: além do webhook, cada página se revalida sozinha em até 1 hora se um aviso falhar.
- Mudança de schema só por **nova** migração `V{n}__*.sql`. Nunca edite uma migração que já rodou.

## Produção

- `IMAGENS_ARMAZENAMENTO=r2` com as credenciais do Cloudflare R2 e `IMAGENS_URL_PUBLICA` apontando para o domínio público do bucket.
- `SITE_URL` é o domínio do site: depois de cada alteração, a API chama `POST {SITE_URL}/api/revalidar/`.
- Com `SITE_URL` em `https://`, a API **não sobe** se `JWT_SEGREDO`, `REVALIDATE_SECRET` ou `IP_SEGREDO` estiverem com valores de exemplo ou tiverem menos de 32 caracteres.
- Backup diário do Postgres (ex.: `pg_dump` agendado ou o backup automático do provedor) com retenção de pelo menos 7 dias.
- Rate limit em memória: com mais de uma instância da API, trocar por Redis.
- Em máquina com antivírus que intercepta HTTPS, o Maven pode precisar de `MAVEN_OPTS="-Djavax.net.ssl.trustStoreType=Windows-ROOT"`.
