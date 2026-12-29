import type { Metadata, Viewport } from "next";
// Fontes servidas pelo próprio site (arquivos .woff2 no bundle), sem chamar o Google Fonts.
import "@fontsource/anton/400.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import { BotaoWhatsFlutuante } from "@/components/BotaoWhatsFlutuante";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";
import { ShellSite } from "@/components/ShellSite";
import { OrcamentoProvider } from "@/components/OrcamentoProvider";
import { LojaProvider } from "@/components/LojaProvider";
import { BannerCookies } from "@/components/BannerCookies";
import { RastreioWhatsApp } from "@/components/RastreioWhatsApp";
import { JsonLd } from "@/components/JsonLd";
import { jsonLdLoja } from "@/lib/seo";
import { site } from "@/lib/site";
import { carregarSite } from "@/lib/loja";
import { promocoesAtivas } from "@/lib/promocoes";

// ISR de 1 h em todas as páginas mesmo quando a API cai no build (aí a página nasce com a reserva e não
// registraria revalidação nenhuma: ficaria com dados velhos até o próximo deploy). Mesmo valor de buscarApi.
export const revalidate = 3600;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.nome} | Drones DJI e Irrigação em Bom Jesus – PI`,
    template: `%s | ${site.nome}`,
  },
  description: site.descricao,
  applicationName: site.nome,
  keywords: [
    "drone agrícola Bom Jesus PI",
    "DJI Agras T100",
    "DJI Agras T70P",
    "DJI Agras T25P",
    "peças drone DJI Piauí",
    "irrigação Bom Jesus Piauí",
    "aspersor Senninger",
    "projeto de irrigação sul do Piauí",
    "insumos agrícolas Bom Jesus",
    "eucalipto tratado Piauí",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: site.nome,
    url: "/",
    title: `${site.nome} | Drones DJI e Irrigação em Bom Jesus – PI`,
    description: site.descricao,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Fachada da loja Agrojem e Multigrãos Irrigação em Bom Jesus (PI)" }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b2a19",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ site: loja }, promocoes] = await Promise.all([carregarSite(), promocoesAtivas()]);
  return (
    <html lang="pt-BR">
      <body>
        <LojaProvider whatsapp={loja.whatsapp} temPromocao={promocoes.length > 0}>
        <OrcamentoProvider>
          <ShellSite cabecalho={<Cabecalho />} rodape={<Rodape />} flutuante={<BotaoWhatsFlutuante />}>
            {children}
          </ShellSite>
        </OrcamentoProvider>
        </LojaProvider>
        <JsonLd dados={jsonLdLoja(loja)} />
        {/* LGPD: GA4 só depois do "Aceitar"; contagem própria de cliques no WhatsApp sem dado pessoal */}
        <BannerCookies />
        <RastreioWhatsApp />
      </body>
    </html>
  );
}
