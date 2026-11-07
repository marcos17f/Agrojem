import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.nomeCompleto,
    short_name: "Agrojem",
    description: site.descricao,
    start_url: "/",
    display: "standalone",
    background_color: "#f6f4ee",
    theme_color: "#0b2a19",
    lang: "pt-BR",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
