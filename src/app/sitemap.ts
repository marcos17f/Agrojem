import type { MetadataRoute } from "next";
import { produtos } from "@/lib/produtos";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const agora = new Date();
  const fixas = [
    { url: "/", prioridade: 1 },
    { url: "/drones/", prioridade: 0.9 },
    { url: "/irrigacao/", prioridade: 0.9 },
    { url: "/produtos/", prioridade: 0.8 },
    { url: "/marcas/", prioridade: 0.6 },
    { url: "/promocoes/", prioridade: 0.7 },
    { url: "/contato/", prioridade: 0.7 },
    { url: "/privacidade/", prioridade: 0.3 },
  ];
  return [
    ...fixas.map((f) => ({ url: `${site.url}${f.url}`, lastModified: agora, changeFrequency: "weekly" as const, priority: f.prioridade })),
    ...(await produtos()).map((p) => ({ url: `${site.url}/produtos/${p.slug}/`, lastModified: agora, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
