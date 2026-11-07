"use client";

import { Icone } from "./Icone";
import { useOrcamento } from "./OrcamentoProvider";

export function BotaoAdicionar({ slug, nome, grande = false }: { slug: string; nome: string; grande?: boolean }) {
  const { adicionar, noOrcamento } = useOrcamento();
  const ja = noOrcamento(slug);
  return (
    <button
      type="button"
      onClick={() => adicionar(slug, nome)}
      className={`${ja ? "btn-escuro" : "btn-broto"} ${grande ? "" : "!px-4 !py-2.5 !text-xs"}`}
      aria-label={ja ? `Adicionar mais uma unidade de ${nome} ao orçamento` : `Adicionar ${nome} ao orçamento`}
    >
      <Icone nome={ja ? "check" : "lista"} className="size-4" />
      {ja ? "No orçamento (+1)" : "Adicionar ao orçamento"}
    </button>
  );
}
