"use client";

import { createContext, useContext, type ReactNode } from "react";
import { site } from "@/lib/site";

/**
 * Leva o WhatsApp atual (editado no painel) para os componentes que rodam no navegador.
 * Paralelo Angular: um serviço `providedIn: "root"` com um valor que o layout preenche.
 */
const Contexto = createContext<string>(site.whatsapp);

export function LojaProvider({ whatsapp, children }: { whatsapp: string; children: ReactNode }) {
  return <Contexto.Provider value={whatsapp}>{children}</Contexto.Provider>;
}

export function useWhatsApp(): string {
  return useContext(Contexto);
}
