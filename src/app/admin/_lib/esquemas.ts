import { z } from "zod";
import { LISTA_FRENTES } from "./crm";

/**
 * Validação no navegador com as MESMAS regras do Bean Validation da API (a API valida de novo: nunca confie no front).
 * Paralelo Angular: os Validators de um Reactive Form.
 */
const slug = z.string().regex(/^$|^[a-z0-9]+(-[a-z0-9]+)*$/, "use só letras minúsculas, números e hífen").max(120);
const texto = (rotulo: string, max: number) => z.string().trim().min(1, `informe ${rotulo}`).max(max, `no máximo ${max} caracteres`);
const opcional = (max: number) => z.string().trim().max(max, `no máximo ${max} caracteres`);
const urlFoto = z.string().regex(/^(\/(?!\/)|https:\/\/).+/, "endereço de foto inválido").max(500);

export const ICONES = ["drone", "bateria", "helice", "bico", "controle", "aspersor", "cano", "gota", "relogio", "gado", "bomba", "semente", "tora", "folha", "software"] as const;

export const esquemaLogin = z.object({
  email: z.string().trim().min(1, "informe o e-mail ou usuário").max(160), // aceita usuário simples (ex.: "teste")
  senha: z.string().min(1, "informe a senha"),
});

export const esquemaProduto = z.object({
  slug,
  nome: texto("o nome", 120),
  categoria: z.string().min(1, "escolha a categoria"),
  divisao: z.enum(["agrojem", "multigraos"], { message: "escolha a divisão" }),
  marca: texto("a marca", 80),
  resumo: texto("o resumo", 400),
  descricao: texto("a descrição", 5000),
  destaques: z.array(texto("o destaque", 120)).max(10, "no máximo 10 destaques"),
  especificacoes: z.array(z.object({ rotulo: texto("o rótulo", 60), valor: texto("o valor", 80) })).max(20, "no máximo 20 especificações"),
  icone: z.enum(ICONES, { message: "escolha o ícone" }),
  selo: opcional(40),
  metaTitulo: opcional(70),
  metaDescricao: opcional(170),
  fotos: z.array(z.object({ url: urlFoto, alt: texto("o texto alternativo da foto", 200) })).max(6, "no máximo 6 fotos"),
  destaque: z.boolean(),
  versao: z.number().int().optional(), // trava otimista: a API recusa (409) se outra pessoa salvou antes
});
export type ProdutoForm = z.infer<typeof esquemaProduto>;

export const esquemaCategoria = z.object({
  slug: z.string().regex(/^$|^[a-z0-9]+(-[a-z0-9]+)*$/, "use só letras minúsculas, números e hífen").max(60),
  nome: texto("o nome", 80),
  descricao: texto("a descrição", 300),
  ordem: z.number().int().min(0, "a ordem não pode ser negativa"),
  frente: z.enum(LISTA_FRENTES, { message: "escolha a frente" }),
});
export type CategoriaForm = z.infer<typeof esquemaCategoria>;

export const esquemaPromocao = z
  .object({
    slug,
    titulo: texto("o título", 120),
    descricao: texto("a descrição", 1000),
    banner: z.union([z.literal(""), urlFoto]),
    condicao: texto("a condição (ex.: Kit com R$ 9.000 de desconto)", 200),
    inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "informe o início"),
    fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "informe o fim"),
    ativa: z.boolean(),
    produtos: z.array(z.string()).max(50, "no máximo 50 produtos"),
    versao: z.number().int().optional(),
  })
  .refine((p) => p.fim >= p.inicio, { path: ["fim"], message: "o fim não pode ser antes do início" });
export type PromocaoForm = z.infer<typeof esquemaPromocao>;

const linkInstagram = z.string().regex(/^https:\/\/(www\.)?instagram\.com\/.+/, "use o link completo do Instagram");
export const esquemaLoja = z.object({
  whatsapp: z.string().regex(/^55\d{10,11}$/, "WhatsApp com 55 + DDD + número, só dígitos"),
  telefoneExibicao: texto("o telefone para exibição", 30),
  endereco: z.object({
    rua: texto("a rua", 150),
    bairro: texto("o bairro", 80),
    cidade: texto("a cidade", 80),
    uf: z.string().regex(/^[A-Z]{2}$/, "UF com 2 letras maiúsculas"),
    cep: z.string().regex(/^\d{5}-\d{3}$/, "CEP no formato 00000-000"),
    pais: z.string(),
  }),
  geo: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  horario: z.array(z.object({ dias: texto("os dias", 40), horas: texto("o horário", 40) })).min(1, "informe ao menos um horário").max(7),
  regiaoAtendida: z.array(texto("a cidade", 60)).min(1, "informe ao menos uma cidade").max(30),
  instagram: z.object({ agrojem: linkInstagram, multigraos: linkInstagram }),
  versao: z.number().int().optional(),
});
export type LojaForm = z.infer<typeof esquemaLoja>;

export const esquemaUsuario = z.object({
  nome: texto("o nome", 100),
  email: z.string().trim().email("e-mail inválido").max(160),
  senha: z.string().max(72, "no máximo 72 caracteres"),
  perfil: z.enum(["ADMIN", "GERENTE", "VENDEDOR", "FINANCEIRO", "EDITOR"]),
  frentes: z.array(z.enum(LISTA_FRENTES)),
  ativo: z.boolean(),
})
  .refine((u) => u.perfil !== "VENDEDOR" || u.frentes.length > 0, { path: ["frentes"], message: "escolha pelo menos uma frente" });
export type UsuarioForm = z.infer<typeof esquemaUsuario>;

// ---------- CRM (mesmas regras dos records da API em crm/*Dtos.java) ----------

const dinheiro = (rotulo: string) =>
  z.number({ message: `informe ${rotulo}` }).refine((v) => Number.isFinite(v), `informe ${rotulo}`)
    .refine((v) => v > 0, "o valor precisa ser maior que zero")
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "valor com até 2 casas decimais");
const data = (mensagem: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, mensagem);

export const esquemaProposta = z.object({ valor: dinheiro("o valor total"), validade: data("informe a validade") });
export const esquemaGanho = z.object({
  valorFinal: dinheiro("o valor final"),
  formaPagamento: z.enum(["PIX", "BOLETO", "CARTAO", "FINANCIAMENTO", "BARTER", "OUTRO"], { message: "escolha a forma de pagamento" }),
  entregaPrevista: data("informe a data prevista de entrega"),
});
export const esquemaPerdido = z
  .object({ motivo: z.enum(["PRECO", "PRAZO", "CONCORRENTE", "SEM_RESPOSTA", "SEM_CREDITO", "DESISTIU", "OUTRO"], { message: "escolha o motivo" }), texto: opcional(300) })
  .refine((p) => p.motivo !== "OUTRO" || p.texto.length > 0, { path: ["texto"], message: "descreva o motivo" });
export const esquemaReabrir = z.object({ justificativa: texto("a justificativa", 300) });

export const esquemaCliente = z.object({
  nome: texto("o nome", 120),
  whatsapp: z.string().refine((w) => /^\d{10,13}$/.test(w.replace(/\D/g, "")), "WhatsApp inválido: informe DDD + número"),
  cidade: texto("a cidade", 80),
  uf: z.string().regex(/^$|^[A-Z]{2}$/, "UF com 2 letras maiúsculas"),
  fazendas: opcional(300),
  culturas: z.array(z.enum(["SOJA", "MILHO", "ALGODAO", "FEIJAO", "FRUTICULTURA", "PASTAGEM", "OUTRA"])).max(7),
  areaHa: z.number().min(0, "a área não pode ser negativa").optional(),
  origem: z.enum(["SITE", "WHATSAPP", "TELEFONE", "BALCAO", "VISITA", "INDICACAO"], { message: "escolha a origem" }),
  aceitaPromocoes: z.boolean(),
  vendedorId: z.number().int().optional(),
  versao: z.number().int().optional(),
});
export type ClienteForm = z.infer<typeof esquemaCliente>;

const itemOrcamento = z.object({
  produtoSlug: z.string().optional(),
  produtoNome: opcional(120),
  quantidade: z.number().int().min(1, "quantidade mínima 1").max(9999, "quantidade máxima 9999"),
}).refine((i) => !!i.produtoSlug || i.produtoNome.length > 0, { path: ["produtoNome"], message: "informe o produto" });

export const esquemaNovoOrcamento = z.object({
  clienteId: z.number({ message: "escolha o cliente" }).int(),
  frente: z.enum(LISTA_FRENTES, { message: "escolha a frente" }),
  origem: z.enum(["WHATSAPP", "TELEFONE", "BALCAO", "VISITA", "INDICACAO"], { message: "escolha a origem" }),
  itens: z.array(itemOrcamento).min(1, "inclua pelo menos um item").max(50, "no máximo 50 itens"),
  observacao: opcional(1000),
  vendedorId: z.number().int().optional(),
});
export type NovoOrcamentoForm = z.infer<typeof esquemaNovoOrcamento>;

/** Erros do Zod no formato { "campo.sub": "mensagem" } (o mesmo do ProblemDetail.campos da API). */
export function errosDe(erro: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const e of erro.issues) campos[e.path.join(".")] ??= e.message;
  return campos;
}

/** Mesmo slug que a API gera: "Aspersor Ação 3/4" → "aspersor-acao-3-4". */
export function gerarSlug(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
