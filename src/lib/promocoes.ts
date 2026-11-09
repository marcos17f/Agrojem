import { buscarApi } from "./api";

/** Promoção ativa como a API devolve (GET /v1/promocoes/ativas). "produtos" são os slugs vinculados. */
export interface Promocao {
  slug: string;
  titulo: string;
  descricao: string;
  banner?: string;
  condicao: string;
  inicio: string; // AAAA-MM-DD
  fim: string; // AAAA-MM-DD
  produtos: string[];
}

/** Sem API (ou API fora no build): nenhuma promoção, e o site fica exatamente como era. */
export async function promocoesAtivas(): Promise<Promocao[]> {
  return buscarApi<Promocao[]>("/v1/promocoes/ativas", "promocoes", []);
}

/** "2026-11-30" → "30/11" (sem fuso: a data é só texto). */
export function diaMes(data: string): string {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}
