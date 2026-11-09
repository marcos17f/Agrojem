# Spec — Pacote Completo (painel, API, promoções, métricas)

Pedido original do cliente: API Spring Boot + PostgreSQL com o catálogo e os dados da loja; site lendo da API via ISR;
painel `/admin` (produtos, categorias, promoções, loja, usuários, métricas); página `/promocoes`; GA4 com consentimento
LGPD e contagem própria de cliques no WhatsApp; manual do painel.

## Critérios de aceite
- Páginas existentes sem diferença visual nem de SEO (testes em `e2e/sem-diferenca.spec.ts`, referências do build anterior).
- `npm run build`, `npm run lint` e `./mvnw verify` verdes; testes de integração com Testcontainers.
- E2E: login → criar produto → aparece no site → orçamento → link do WhatsApp contém o produto.
- Lighthouse mobile da home e de um produto não piora.
