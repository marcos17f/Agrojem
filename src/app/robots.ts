import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // homologação: o Google não pode indexar uma cópia do site
  if (process.env.NAO_INDEXAR === "1") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/orcamento/", "/admin/"] }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
