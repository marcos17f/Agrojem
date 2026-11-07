import { site } from "./site";

/** Monta o link wa.me com a mensagem já codificada. */
export function linkWhatsApp(mensagem: string): string {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

export type Setor = "drones" | "irrigacao" | "geral";

const saudacoes: Record<Setor, string> = {
  drones: "Olá, Agrojem Drones! Vim pelo site e quero saber mais sobre drones agrícolas DJI.",
  irrigacao: "Olá, Multigrãos Irrigação! Vim pelo site e quero um orçamento de irrigação.",
  geral: "Olá! Vim pelo site da Agrojem & Multigrãos e gostaria de atendimento.",
};

export function linkSetor(setor: Setor): string {
  return linkWhatsApp(saudacoes[setor]);
}

export function linkProduto(nomeProduto: string): string {
  return linkWhatsApp(`Olá! Vim pelo site e tenho interesse em: *${nomeProduto}*. Pode me passar valores e disponibilidade?`);
}
