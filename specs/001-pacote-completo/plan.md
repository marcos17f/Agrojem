# Plano — Pacote Completo

## Decisões (aprovadas com as recomendações)
- Seed com os **32** produtos atuais (o README dizia 19), 8 categorias e dados da loja, mesmos slugs.
- `Categoria` passa a `string` (categorias editáveis). As 8 originais não podem ser apagadas (rotas fixas dependem delas).
- Vitrine/vídeo/heroImagem/crédito dos drones: guardados em JSONB, preservados pelo seed, sem edição no painel nesta versão.
- Fotos: até 6 por produto; o site usa a 1ª (galeria mudaria o visual); todas vão para o JSON-LD.
- Imagens enviadas: a API gera WebP em 640/1080/1920 (mesmo padrão `_w{n}` do `scripts/imagens.mjs`); o `imagem-loader.ts` mapeia — sem custo de otimização de imagem da Vercel.
- Painel fala com a API por rewrite (`/painel-api/*`): cookie JWT httpOnly fica no domínio do site; o `middleware.ts` só confere se o cookie existe, quem autoriza é a API.
- Componentes client recebem dados da API por props/contexto (`LojaProvider`), com os valores atuais de fallback.

## Etapas
1. API + banco + seed  2. Site lendo da API  3. Login + painel produtos/categorias  4. Imagens
5. Promoções + /promocoes  6. Configurações da loja  7. Métricas + LGPD  8. Testes E2E  9. Manual
