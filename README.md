# Agrojem & Multigrãos — protótipo do site

Site único das duas marcas (Agrojem Gurguéia Vale / Agrojem Drones + Multigrãos Irrigação), Bom Jesus – PI.

| Camada | Tecnologia |
|---|---|
| Linguagem | TypeScript (strict + `noUncheckedIndexedAccess`) |
| Framework | Next.js 15 (App Router, export estático) |
| Interface | React 19 |
| Estilo | Tailwind CSS v4 (tema em `src/app/globals.css`) |
| Fontes | Anton + Manrope via `@fontsource` (servidas pelo próprio site) |

## Rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # gera a pasta /out (site estático)
npm start        # serve a pasta /out
```

> Use TypeScript 5 (`typescript@5`). O TS 7 ainda não é compatível com o `next.config.ts` do Next 15.

## Estrutura

```
src/
  app/                    rotas (App Router)
    page.tsx              home
    drones/               linha DJI Agras + comparativo
    irrigacao/            sistemas + formulário de projeto
    produtos/             catálogo com filtro/busca
    produtos/[slug]/      19 páginas estáticas de produto (SEO)
    orcamento/            lista de orçamento → WhatsApp
    contato/              mapa + canais por setor
    sitemap.ts robots.ts manifest.ts icon.svg
  components/             Cabeçalho, Rodapé, CardProduto, FormProjeto, Catálogo…
  lib/
    site.ts               dados da empresa (endereço, WhatsApp, horário) ← edite aqui
    produtos.ts           catálogo
    seo.ts                metadata + JSON-LD (Store, Product, FAQ, Breadcrumb)
    whatsapp.ts           geração dos links wa.me
```

## SEO incluído

- `metadata` por página (title, description, canonical, Open Graph, Twitter)
- JSON-LD: `Store/LocalBusiness`, `Product`, `FAQPage`, `BreadcrumbList`, `ItemList`
- `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `og.jpg`
- HTML estático (Google lê tudo sem JS), imagens WebP, `lang="pt-BR"`, HTML semântico e acessível

## Antes de publicar (pendências)

- [ ] Confirmar **horário**, **cidades atendidas** e **coordenadas** em `src/lib/site.ts`
- [ ] Trocar o logo provisório (`components/Logo.tsx`) pelos SVGs oficiais
- [ ] Fotos reais em alta (as atuais vieram de prints do Instagram)
- [ ] Registrar domínio e definir `NEXT_PUBLIC_SITE_URL`
- [ ] Google Search Console + Perfil da Empresa no Google com o mesmo endereço/telefone
