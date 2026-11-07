import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera um site 100% estático (pasta /out): hospeda em qualquer lugar (Vercel, Netlify, Hostinger)
  output: "export",
  trailingSlash: true,
  // site estático não tem servidor de imagens: as versões 640/1080/1920 saem de scripts/imagens.mjs
  images: { loader: "custom", loaderFile: "./src/lib/imagem-loader.ts", deviceSizes: [640, 1080, 1920], imageSizes: [320] },
};

export default nextConfig;
