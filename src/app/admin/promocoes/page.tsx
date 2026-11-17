"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import type { PromocaoAdmin } from "../_lib/tipos";

const cores: Record<PromocaoAdmin["status"], string> = {
  vigente: "bg-broto/40 text-mata",
  agendada: "bg-agua/15 text-anil",
  encerrada: "bg-palha text-tinta/70",
  inativa: "bg-palha text-tinta/70",
};

const dataBr = (d: string) => d.split("-").reverse().join("/");

export default function PromocoesAdmin() {
  const { avisar, confirmar } = usePainel();
  const [lista, setLista] = useState<PromocaoAdmin[] | null>(null);

  const carregar = useCallback(() => {
    api<PromocaoAdmin[]>("/admin/promocoes").then(setLista).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(carregar, [carregar]);

  async function alternar(p: PromocaoAdmin) {
    if (p.ativa && !(await confirmar(`Desativar "${p.titulo}"? Ela sai do site na hora.`, "Desativar"))) return;
    try {
      await api(`/admin/promocoes/${p.id}/ativa`, { metodo: "PATCH", corpo: { ativa: !p.ativa } });
      avisar(p.ativa ? "Promoção desativada." : "Promoção ativada.");
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  return (
    <>
      <Titulo titulo="Promoções" texto="Aparecem em /promocoes, numa faixa na home e com selo nos produtos, só entre o início e o fim.">
        <Link href="/admin/marketing/promocoes/nova/" className="btn-escuro">+ Nova promoção</Link>
      </Titulo>
      {lista === null ? (
        <p className="text-tinta/60">Carregando…</p>
      ) : lista.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-mata/20 p-10 text-center text-tinta/60">Nenhuma promoção cadastrada ainda.</p>
      ) : (
        <ul className="space-y-3">
          {lista.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-mata/10">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/marketing/promocoes/${p.id}/`} className="font-extrabold hover:text-folha">{p.titulo}</Link>
                <p className="text-xs text-tinta/60">{p.condicao} · {dataBr(p.inicio)} a {dataBr(p.fim)} · {p.produtos.length} produto(s)</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${cores[p.status]}`}>{p.status}</span>
              <button type="button" onClick={() => alternar(p)} className="btn bg-palha !px-4 !py-2 text-xs text-tinta hover:bg-areia">{p.ativa ? "Desativar" : "Ativar"}</button>
              <Link href={`/admin/marketing/promocoes/${p.id}/`} className="btn-escuro !px-4 !py-2 text-xs">Editar</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
