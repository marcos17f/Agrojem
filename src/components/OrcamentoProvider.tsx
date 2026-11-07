"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * "Carrinho de orçamento". Como no agro o fechamento é no WhatsApp,
 * em vez de checkout o cliente monta a lista e manda tudo de uma vez.
 * Paralelo Angular: é um service singleton com BehaviorSubject, só que via Context.
 */
export interface ItemOrcamento {
  slug: string;
  nome: string;
  qtd: number;
}

interface OrcamentoCtx {
  itens: ItemOrcamento[];
  total: number;
  adicionar: (slug: string, nome: string) => void;
  alterarQtd: (slug: string, qtd: number) => void;
  remover: (slug: string) => void;
  limpar: () => void;
  noOrcamento: (slug: string) => boolean;
}

const Ctx = createContext<OrcamentoCtx | null>(null);
const CHAVE = "agrojem-orcamento-v1";

export function OrcamentoProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemOrcamento[]>([]);
  const [carregado, setCarregado] = useState(false);

  // Lê o que o cliente já tinha montado (localStorage pode falhar em aba anônima, por isso o try).
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) setItens(JSON.parse(salvo) as ItemOrcamento[]);
    } catch {
      /* segue sem persistência */
    }
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(CHAVE, JSON.stringify(itens));
    } catch {
      /* ignora */
    }
  }, [itens, carregado]);

  const adicionar = useCallback((slug: string, nome: string) => {
    setItens((atual) =>
      atual.some((i) => i.slug === slug)
        ? atual.map((i) => (i.slug === slug ? { ...i, qtd: i.qtd + 1 } : i))
        : [...atual, { slug, nome, qtd: 1 }],
    );
  }, []);

  const alterarQtd = useCallback((slug: string, qtd: number) => {
    setItens((atual) => atual.map((i) => (i.slug === slug ? { ...i, qtd: Math.max(1, Math.min(999, qtd)) } : i)));
  }, []);

  const remover = useCallback((slug: string) => setItens((a) => a.filter((i) => i.slug !== slug)), []);
  const limpar = useCallback(() => setItens([]), []);

  const valor = useMemo<OrcamentoCtx>(
    () => ({
      itens,
      total: itens.reduce((s, i) => s + i.qtd, 0),
      adicionar,
      alterarQtd,
      remover,
      limpar,
      noOrcamento: (slug) => itens.some((i) => i.slug === slug),
    }),
    [itens, adicionar, alterarQtd, remover, limpar],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useOrcamento(): OrcamentoCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useOrcamento precisa estar dentro de <OrcamentoProvider>");
  return ctx;
}
