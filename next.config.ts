import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera um site 100% estático (pasta /out): hospeda em qualquer lugar (Vercel, Netlify, Hostinger)
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
