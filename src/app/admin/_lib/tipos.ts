import type { Produto } from "@/lib/produtos";
import type { Loja } from "@/lib/loja";
import type { Frente } from "./crm";

/** Formatos que a API devolve para o painel (mesmos nomes do back). */

export type Perfil = "ADMIN" | "GERENTE" | "VENDEDOR" | "FINANCEIRO" | "EDITOR";

export interface Sessao {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  frentes: Frente[];
  modulos?: string[];
  permissoes?: string[];
}

export type ProdutoAdmin = Produto & { id: number; ativo: boolean; destaque: boolean; ordem: number; fotos: Foto[]; versao: number };

export interface Foto {
  url: string;
  alt: string;
}

export interface CategoriaAdmin {
  slug: string;
  nome: string;
  descricao: string;
  ordem: number;
  protegida: boolean;
  frente: Frente;
}

export interface PromocaoAdmin {
  id: number;
  slug: string;
  titulo: string;
  descricao: string;
  banner?: string;
  condicao: string;
  inicio: string;
  fim: string;
  ativa: boolean;
  status: "agendada" | "vigente" | "encerrada" | "inativa";
  produtos: string[];
  versao: number;
}

export interface UsuarioAdmin {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  frentes: Frente[];
  ativo: boolean;
  criadoEm: string;
}

export type LojaAdmin = Omit<Loja, "horario" | "regiaoAtendida"> & { horario: { dias: string; horas: string }[]; regiaoAtendida: string[]; versao: number };

export interface Metricas {
  dias: number;
  total: number;
  porDia: { chave: string; cliques: number }[];
  porOrigem: { chave: string; cliques: number }[];
  porSetor: { chave: string; cliques: number }[];
  produtos: { slug: string; nome: string; cliques: number }[];
}
