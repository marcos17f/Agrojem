"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CardProduto } from "./CardProduto";
import type { Categoria, Produto } from "@/lib/produtos";

/** Remove acentos para "aspersao" achar "aspersão". */
const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Os dados chegam por props da página (servidor), já vindos da API. Paralelo Angular: @Input() do componente pai. */
export function Catalogo({ produtos, categorias }: { produtos: Produto[]; categorias: Record<Categoria, { nome: string }> }) {
  const todas = Object.keys(categorias);
  const params = useSearchParams();
  const router = useRouter();
  const inicial = params.get("categoria");
  const [cat, setCat] = useState<Categoria | "todas">(todas.includes(inicial as Categoria) ? (inicial as Categoria) : "todas");
  const [busca, setBusca] = useState("");

  const lista = useMemo(() => {
    const q = normalizar(busca.trim());
    return produtos.filter(
      (p) =>
        (cat === "todas" || p.categoria === cat) &&
        (!q || normalizar(`${p.nome} ${p.marca} ${p.resumo}`).includes(q)),
    );
  }, [cat, busca, produtos]);

  function escolher(c: Categoria | "todas") {
    setCat(c);
    // Mantém o filtro na URL: dá para compartilhar o link já filtrado no WhatsApp.
    router.replace(c === "todas" ? "/produtos/" : `/produtos/?categoria=${c}`, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias">
          {(["todas", ...todas] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              onClick={() => escolher(c)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                cat === c ? "bg-mata text-white" : "bg-white text-tinta/70 ring-1 ring-mata/10 hover:ring-mata/30"
              }`}
            >
              {c === "todas" ? "Todos" : categorias[c]?.nome}
            </button>
          ))}
        </div>
        <label className="relative w-full lg:w-80">
          <span className="sr-only">Buscar produto</span>
          <input value={busca} onChange={(e) => setBusca(e.target.value)} type="search" placeholder="Buscar: bateria, aspersor, T70P…" className="campo !rounded-full" />
        </label>
      </div>

      <p className="text-sm text-tinta/60" aria-live="polite">
        {lista.length} {lista.length === 1 ? "produto encontrado" : "produtos encontrados"}
        {cat !== "todas" && ` em ${categorias[cat]?.nome}`}
      </p>

      {lista.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lista.map((p) => <CardProduto key={p.slug} produto={p} />)}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-mata/20 p-12 text-center text-tinta/60">
          Nada encontrado. Tente outro termo ou fale com a equipe no WhatsApp — se não estiver aqui, a gente provavelmente consegue.
        </div>
      )}
    </div>
  );
}
