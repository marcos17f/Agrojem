"use client";

import { createContext, useContext, type ReactNode } from "react";
import { site } from "@/lib/site";

/**
 * Leva dados do painel para os componentes que rodam no navegador: o WhatsApp atual e se há promoção ativa.
 * Paralelo Angular: um serviço `providedIn: "root"` com valores que o layout preenche.
 */
const Contexto = createContext({ whatsapp: site.whatsapp as string, temPromocao: false });

export function LojaProvider({ whatsapp, temPromocao, children }: { whatsapp: string; temPromocao: boolean; children: ReactNode }) {
  return <Contexto.Provider value={{ whatsapp, temPromocao }}>{children}</Contexto.Provider>;
}

export function useWhatsApp(): string {
  return useContext(Contexto).whatsapp;
}

export function useTemPromocao(): boolean {
  return useContext(Contexto).temPromocao;
}
