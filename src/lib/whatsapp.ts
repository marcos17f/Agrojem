import { site } from "./site";

/** Monta o link wa.me com a mensagem já codificada. `numero` vem do painel (padrão: o de site.ts). */
export function linkWhatsApp(mensagem: string, numero: string = site.whatsapp): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

export type Setor = "drones" | "irrigacao" | "geral";

const saudacoes: Record<Setor, string> = {
  drones: "Olá, Agrojem Drones! Vim pelo site e quero saber mais sobre drones agrícolas DJI.",
  irrigacao: "Olá, Multigrãos Irrigação! Vim pelo site e quero um orçamento de irrigação.",
  geral: "Olá! Vim pelo site da Agrojem & Multigrãos e gostaria de atendimento.",
};

export function linkSetor(setor: Setor, numero?: string): string {
  return linkWhatsApp(saudacoes[setor], numero);
}

export function linkProduto(nomeProduto: string, numero?: string): string {
  return linkWhatsApp(`Olá! Vim pelo site e tenho interesse em: *${nomeProduto}*. Pode me passar valores e disponibilidade?`, numero);
}

// ---------- Métricas: evento whatsapp_click ----------

export type OrigemClique = "botao_flutuante" | "produto" | "orcamento" | "form_projeto" | "promocao" | "cabecalho" | "pagina";

export interface CliqueWhatsApp {
  origem: OrigemClique;
  setor?: Setor;
  /** Slugs (o orçamento manda vários). */
  produtos?: string[];
}

/** Atributos para marcar um link do WhatsApp; o RastreioWhatsApp (no layout) lê no clique. Serve em componente de servidor. */
export function dadosClique({ origem, setor, produtos }: CliqueWhatsApp) {
  return { "data-origem": origem, "data-setor": setor, "data-produtos": produtos?.join(",") };
}

/** Descobre o setor pela saudação do link (links antigos sem data-setor). */
export function setorDoLink(href: string): Setor | undefined {
  const texto = decodeURIComponent(href.split("?text=")[1] ?? "");
  return (Object.keys(saudacoes) as Setor[]).find((s) => saudacoes[s] === texto);
}
