/** Valores do CRM com os MESMOS nomes dos enums da API (se a tela mandar um valor que a API não conhece, ela recusa). */

export const FRENTES = { GURGUEIA: "Gurguéia (insumos)", DRONES: "Drones", IRRIGACAO: "Irrigação" } as const;
export type Frente = keyof typeof FRENTES;
export const LISTA_FRENTES = Object.keys(FRENTES) as Frente[];
/** Ícone de cada frente no funil (nomes do componente Icone). */
export const ICONE_FRENTE = { GURGUEIA: "semente", DRONES: "drone", IRRIGACAO: "gota" } as const satisfies Record<Frente, string>;

export const PERFIS = {
  ADMIN: "Administrador",
  GERENTE: "Gerente",
  VENDEDOR: "Vendedor",
  FINANCEIRO: "Financeiro",
  EDITOR: "Editor",
} as const;

export const STATUS = {
  NOVO: "Novo",
  EM_ATENDIMENTO: "Em atendimento",
  PROPOSTA_ENVIADA: "Proposta enviada",
  NEGOCIACAO: "Negociação",
  GANHO: "Ganho",
  PERDIDO: "Perdido",
} as const;
export type Status = keyof typeof STATUS;
export const LISTA_STATUS = Object.keys(STATUS) as Status[];

export const ORIGENS = { SITE: "Site", WHATSAPP: "WhatsApp", TELEFONE: "Telefone", BALCAO: "Balcão", VISITA: "Visita", INDICACAO: "Indicação" } as const;
export type Origem = keyof typeof ORIGENS;
/** O pedido do site entra sozinho: no painel não se escolhe "Site". */
export const ORIGENS_PAINEL = (Object.keys(ORIGENS) as Origem[]).filter((o) => o !== "SITE");

export const FORMAS_PAGAMENTO = { PIX: "Pix", BOLETO: "Boleto", CARTAO: "Cartão", FINANCIAMENTO: "Financiamento", BARTER: "Barter (troca por grãos)", OUTRO: "Outro" } as const;
export type FormaPagamento = keyof typeof FORMAS_PAGAMENTO;

export const MOTIVOS_PERDA = { PRECO: "Preço", PRAZO: "Prazo", CONCORRENTE: "Concorrente", SEM_RESPOSTA: "Sem resposta", SEM_CREDITO: "Sem crédito", DESISTIU: "Desistiu", OUTRO: "Outro" } as const;
export type MotivoPerda = keyof typeof MOTIVOS_PERDA;

export const CULTURAS = { SOJA: "Soja", MILHO: "Milho", ALGODAO: "Algodão", FEIJAO: "Feijão", FRUTICULTURA: "Fruticultura", PASTAGEM: "Pastagem", OUTRA: "Outra" } as const;
export type Cultura = keyof typeof CULTURAS;

export const ALERTAS = { ESFRIANDO: "Esfriando", SEM_RESPOSTA: "Sem resposta", PROPOSTA_VENCIDA: "Proposta vencida" } as const;
export type Alerta = keyof typeof ALERTAS;

export interface Pessoa {
  id: number;
  nome: string;
}

export interface Vendedor extends Pessoa {
  perfil: "ADMIN" | "GERENTE" | "VENDEDOR";
  frentes: Frente[];
}

export interface Item {
  produtoSlug?: string;
  produtoNome: string;
  quantidade: number;
}

export interface Card {
  id: number;
  pedido?: number;
  cliente: { id: number; nome: string; cidade: string; uf?: string; whatsapp: string };
  frente: Frente;
  origem: Origem;
  status: Status;
  statusDesde: string;
  vendedor?: Pessoa;
  itens: Item[];
  valorProposta?: number;
  validadeProposta?: string;
  valorFinal?: number;
  formaPagamento?: FormaPagamento;
  entregaPrevista?: string;
  motivoPerda?: MotivoPerda;
  criadoEm: string;
  alertas: Alerta[];
  podeOperar: boolean;
  versao: number;
}

export interface Quadro {
  numeros: { novosHoje: number; emAberto: number; valorEmNegociacao: number; ganhosMes: number; valorGanhoMes: number; conversaoMes?: number };
  cards: Card[];
  validadePadraoDias: number;
}

export interface Evento {
  tipo: "CRIADO" | "STATUS" | "VALOR" | "RESPONSAVEL" | "ITENS" | "REABERTO";
  usuario?: Pessoa;
  de?: string;
  para?: string;
  valor?: number;
  observacao?: string;
  em: string;
}

export interface Detalhe {
  card: Card;
  observacao?: string;
  primeiraRespostaEm?: string;
  propostaEm?: string;
  fechadoEm?: string;
  motivoPerdaTexto?: string;
  historico: Evento[];
}

export interface ClienteResumo {
  id: number;
  nome: string;
  whatsapp: string;
  cidade: string;
  uf?: string;
  origem: Origem;
  vendedor?: Pessoa;
  aceitaPromocoes: boolean;
  arquivado: boolean;
}

export interface Cliente extends ClienteResumo {
  fazendas?: string;
  culturas: Cultura[];
  areaHa?: number;
  consentimentoEm?: string;
  consentimentoCanal?: string;
  criadoEm: string;
  versao: number;
  carteira: { de?: Pessoa; para?: Pessoa; por?: Pessoa; em: string }[];
  orcamentos: { id: number; frente: Frente; status: Status; vendedor?: Pessoa; valorProposta?: number; valorFinal?: number; criadoEm: string; fechadoEm?: string }[];
  totalGanho: number;
  ultimaCompra?: string;
}

// ---------- formatação ----------

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moedaCurta = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });

export const reais = (v?: number | null) => (v == null ? "—" : moeda.format(v));
export const reaisCurto = (v?: number | null) => (v == null ? "—" : v >= 100_000 ? moedaCurta.format(v) : moeda.format(v));

/** Perfis com visão gerencial no CRM (espelha Logado.admin no backend). */
export const ehGestor = (perfil?: string | null) => perfil === "ADMIN" || perfil === "GERENTE";

/** "185.000,50", "185000.50", "185.000" ou "R$ 185.000" → 185000.5 / 185000; vazio ou inválido → NaN. */
export function lerReais(texto: string): number {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return NaN;
  if (limpo.includes(",")) return Number(limpo.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) return Number(limpo.replace(/\./g, ""));
  return Number(limpo);
}

/** "5500900000001" → "(00) 90000-0001" (preserva DDD 55 quando sem DDI). */
export function telefone(w: string): string {
  const d = w.length >= 12 && w.startsWith("55") ? w.slice(2) : w;
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

export const dataBr = (d?: string) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");
export const dataHoraBr = (i?: string) =>
  i ? new Date(i).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

/** "agora", "há 25 min", "há 3 h", "há 2 dias". */
export function haQuanto(i: string, agora = Date.now()): string {
  const min = Math.max(0, Math.round((agora - new Date(i).getTime()) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.round(h / 24)} dia${h >= 36 ? "s" : ""}`;
}

/** AAAA-MM-DD de hoje (+n dias) no fuso da loja. */
export function diaLoja(somar = 0): string {
  return new Date(Date.now() + somar * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" });
}
