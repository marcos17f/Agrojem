import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Servidor Node (Vercel ou similar): páginas estáticas com ISR, revalidadas pela API quando o painel altera algo.
  trailingSlash: true,
  // as versões 640/1080/1920 saem de scripts/imagens.mjs (fotos do site) e da API (fotos enviadas pelo painel)
  images: { loader: "custom", loaderFile: "./src/lib/imagem-loader.ts", deviceSizes: [640, 1080, 1920], imageSizes: [320] },
  // em desenvolvimento as fotos enviadas ficam na API (armazenamento local); em produção vêm direto do R2
  async rewrites() {
    const api = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");
    return [{ source: "/imagens/:caminho*", destination: `${api}/imagens/:caminho*` }];
  },
  async headers() {
    return [
      {
        source: "/:caminho*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          // diretivas que não quebram scripts/estilos do site (GA, JSON-LD): sem plugins, sem <base> falso, formulários só para o próprio site, ninguém embute o site
          { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" },
          ...(process.env.NAO_INDEXAR === "1" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
        ],
      },
    ];
  },
};

export default nextConfig;
