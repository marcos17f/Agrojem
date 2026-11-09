import { buscarApi } from "./api";
import { enderecoCompleto, mapaEmbedUrl, mapaLinkUrl, site } from "./site";

/** Campos que a loja edita sozinha no painel (/admin/loja). O resto do `site` (nome, URL, textos de SEO) é fixo. */
export interface Loja {
  whatsapp: string;
  telefoneExibicao: string;
  endereco: { rua: string; bairro: string; cidade: string; uf: string; cep: string; pais: string };
  geo: { lat: number; lng: number };
  horario: readonly { dias: string; horas: string }[];
  regiaoAtendida: readonly string[];
  instagram: { agrojem: string; multigraos: string };
}

export type Site = Omit<typeof site, keyof Loja> & Loja;

/**
 * Mesmo formato de `site`, `enderecoCompleto` e dos links do mapa, mas com os dados atuais da API.
 * Uso nos componentes de servidor: `const { site, enderecoCompleto } = await carregarSite();` (o JSX não muda).
 * Paralelo Spring: é um @Service com @Cacheable("loja") invalidado pelo painel.
 */
export async function carregarSite() {
  const loja = await buscarApi<Loja>("/v1/loja", "loja", site);
  const s: Site = { ...site, ...loja };
  const e = s.endereco;
  // endereço igual ao original: mantém os links do mapa exatamente como eram
  const mesmoEndereco = e.rua === site.endereco.rua && e.cidade === site.endereco.cidade;
  const busca = encodeURIComponent(`${e.rua}, ${e.cidade} - ${e.uf}`);
  return {
    site: s,
    enderecoCompleto: mesmoEndereco ? enderecoCompleto : `${e.rua}, ${e.bairro}, ${e.cidade} – ${e.uf}`,
    mapaEmbedUrl: mesmoEndereco ? mapaEmbedUrl : `https://www.google.com/maps?q=${busca}&output=embed`,
    mapaLinkUrl: mesmoEndereco ? mapaLinkUrl : `https://www.google.com/maps/search/?api=1&query=${busca}`,
  };
}
