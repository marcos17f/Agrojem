import type { Metadata } from "next";
import { site } from "./site";
import type { Produto } from "./produtos";
import type { Site } from "./loja";

/** Helper para metadata de cada página: título, descrição, canonical e Open Graph num lugar só. */
export function meta({ titulo, descricao, caminho, imagem = "/og.jpg" }: { titulo: string; descricao: string; caminho: string; imagem?: string }): Metadata {
  return {
    title: titulo,
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      title: `${titulo} | ${site.nome}`,
      description: descricao,
      url: caminho,
      siteName: site.nome,
      locale: "pt_BR",
      type: "website",
      images: [{ url: imagem, width: 1200, height: 630, alt: titulo }],
    },
    twitter: { card: "summary_large_image", title: titulo, description: descricao, images: [imagem] },
  };
}

/** Schema.org da loja física — é o que alimenta o Google Maps / painel da empresa e buscas "perto de mim". */
export function jsonLdLoja(loja: Site = site) {
  const site = loja; // dados atuais do painel (mesmo formato do site.ts)
  return {
    "@context": "https://schema.org",
    "@type": ["Store", "LocalBusiness"],
    "@id": `${site.url}/#loja`,
    name: site.nomeCompleto,
    alternateName: [site.marcas.agrojem, site.marcas.drones, site.marcas.multigraos],
    description: site.descricao,
    url: site.url,
    image: `${site.url}/img/loja-agrojem-multigraos-bom-jesus.webp`,
    logo: `${site.url}/icon.svg`,
    telephone: `+${site.whatsapp}`,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.endereco.rua,
      addressLocality: site.endereco.cidade,
      addressRegion: site.endereco.uf,
      postalCode: site.endereco.cep,
      addressCountry: site.endereco.pais,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.geo.lat, longitude: site.geo.lng },
    areaServed: site.regiaoAtendida.map((c) => ({ "@type": "Place", name: c })),
    sameAs: [site.instagram.agrojem, site.instagram.multigraos],
    makesOffer: [
      "Venda de drones agrícolas DJI Agras",
      "Peças e assistência técnica de drones",
      "Treinamento de pilotos de drone",
      "Projeto e instalação de sistemas de irrigação",
      "Materiais de irrigação",
      "Insumos agrícolas",
      "Eucalipto tratado",
    ].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n } })),
  };
}

export function jsonLdProduto(p: Produto) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nome,
    description: p.descricao,
    brand: { "@type": "Brand", name: p.marca },
    category: p.categoria,
    image: p.imagem ? absoluta(p.imagem) : `${site.url}/og.jpg`,
    url: `${site.url}/produtos/${p.slug}/`,
    seller: { "@id": `${site.url}/#loja` },
  };
}

export function jsonLdFaq(perguntas: { p: string; r: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: perguntas.map(({ p, r }) => ({ "@type": "Question", name: p, acceptedAnswer: { "@type": "Answer", text: r } })),
  };
}

export function jsonLdBreadcrumb(itens: { nome: string; caminho: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: itens.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nome, item: `${site.url}${it.caminho}` })),
  };
}

/** Foto do site ("/img/x.webp") vira URL completa; foto enviada pelo painel (R2) já é completa. */
function absoluta(url: string) {
  return url.startsWith("http") ? url : `${site.url}${url}`;
}
