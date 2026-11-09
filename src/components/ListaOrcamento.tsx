"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Icone } from "./Icone";
import { useOrcamento } from "./OrcamentoProvider";
import { linkWhatsApp } from "@/lib/whatsapp";
import { registrarClique } from "@/lib/metricas";
import { useWhatsApp } from "./LojaProvider";

export function ListaOrcamento() {
  const { itens, alterarQtd, remover, limpar, total } = useOrcamento();
  const [erro, setErro] = useState("");
  const whatsapp = useWhatsApp();

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const nome = String(d.get("nome") ?? "").trim();
    const cidade = String(d.get("cidade") ?? "").trim();
    const obs = String(d.get("obs") ?? "").trim();
    if (!nome || !cidade) return setErro("Informe seu nome e sua cidade para a equipe já calcular o frete.");
    setErro("");
    const linhas = [
      `*Pedido de orçamento pelo site* 🧾`,
      ``,
      ...itens.map((i) => `• ${i.qtd}x ${i.nome}`),
      ``,
      `*Nome:* ${nome}`,
      `*Cidade:* ${cidade}`,
      ...(obs ? [`*Obs.:* ${obs}`] : []),
    ];
    registrarClique({ origem: "orcamento", produtos: itens.map((i) => i.slug) });
    window.open(linkWhatsApp(linhas.join("\n"), whatsapp), "_blank", "noopener");
  }

  if (itens.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-mata/20 bg-white p-12 text-center">
        <Icone nome="lista" className="mx-auto size-12 text-folha" />
        <h2 className="mt-4 text-xl font-extrabold">Seu orçamento está vazio</h2>
        <p className="mt-2 text-tinta/65">Navegue pelo catálogo e toque em “Adicionar ao orçamento”.</p>
        <Link href="/produtos/" className="btn-escuro mt-6">Ver produtos <Icone nome="seta" className="size-4" /></Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{total} {total === 1 ? "item" : "itens"}</h2>
          <button type="button" onClick={limpar} className="text-sm font-semibold text-red-700 hover:underline">Limpar lista</button>
        </div>
        <ul className="divide-y divide-mata/10 rounded-3xl bg-white ring-1 ring-mata/10">
          {itens.map((i) => (
            <li key={i.slug} className="flex flex-wrap items-center gap-4 p-5">
              <Link href={`/produtos/${i.slug}/`} className="min-w-0 flex-1 font-bold hover:text-folha">{i.nome}</Link>
              <div className="flex items-center rounded-full ring-1 ring-mata/15">
                <button type="button" onClick={() => alterarQtd(i.slug, i.qtd - 1)} className="grid size-9 place-items-center rounded-full text-lg hover:bg-areia" aria-label={`Diminuir ${i.nome}`}>−</button>
                <input
                  type="number"
                  min={1}
                  value={i.qtd}
                  onChange={(e) => alterarQtd(i.slug, Number(e.target.value) || 1)}
                  className="w-12 bg-transparent text-center font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label={`Quantidade de ${i.nome}`}
                />
                <button type="button" onClick={() => alterarQtd(i.slug, i.qtd + 1)} className="grid size-9 place-items-center rounded-full text-lg hover:bg-areia" aria-label={`Aumentar ${i.nome}`}>+</button>
              </div>
              <button type="button" onClick={() => remover(i.slug)} className="grid size-9 place-items-center rounded-full text-tinta/50 hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${i.nome}`}>
                <Icone nome="fechar" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <Link href="/produtos/" className="inline-flex items-center gap-1 text-sm font-bold text-folha hover:underline">+ Adicionar mais produtos</Link>
      </div>

      <form onSubmit={enviar} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-mata/10 lg:sticky lg:top-28">
        <h2 className="text-lg font-extrabold">Seus dados</h2>
        <label className="block space-y-1.5 text-sm font-semibold">Nome *<input name="nome" className="campo" autoComplete="name" /></label>
        <label className="block space-y-1.5 text-sm font-semibold">Cidade *<input name="cidade" className="campo" placeholder="Ex.: Bom Jesus – PI" /></label>
        <label className="block space-y-1.5 text-sm font-semibold">Observações<textarea name="obs" rows={3} className="campo resize-none" placeholder="Modelo do seu drone, bitola, prazo…" /></label>
        {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
        <button type="submit" className="btn-zap w-full !py-4 text-base"><Icone nome="zap" className="size-5" /> Enviar orçamento</button>
      </form>
    </div>
  );
}
