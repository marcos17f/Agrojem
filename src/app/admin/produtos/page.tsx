"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import type { CategoriaAdmin, ProdutoAdmin } from "../_lib/tipos";

export default function ProdutosAdmin() {
  const { avisar, confirmar, sessao } = usePainel();
  const router = useRouter();
  const somenteLeitura = !sessao || sessao.perfil === "VENDEDOR";
  const [lista, setLista] = useState<ProdutoAdmin[] | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [categorias, setCategorias] = useState<CategoriaAdmin[]>([]);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [situacao, setSituacao] = useState("");
  const ctrlRef = useRef<AbortController | null>(null);

  const carregar = useCallback(async () => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const q = new URLSearchParams({ busca, categoria, ativo: situacao });
    setErroCarga(null);
    try {
      const dados = await api<ProdutoAdmin[]>(`/admin/produtos?${q}`, { signal: ctrl.signal });
      if (!ctrl.signal.aborted) setLista(dados);
    } catch (e) {
      if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
      const msg = mensagemDe(e);
      setErroCarga(msg);
      avisar(msg, "erro");
    }
  }, [busca, categoria, situacao, avisar]);

  useEffect(() => {
    const t = setTimeout(carregar, 250); // espera parar de digitar
    return () => {
      clearTimeout(t);
      ctrlRef.current?.abort();
    };
  }, [carregar]);

  useEffect(() => {
    api<CategoriaAdmin[]>("/admin/categorias").then(setCategorias).catch(() => {});
  }, []);

  async function alternarAtivo(p: ProdutoAdmin) {
    if (p.ativo && !(await confirmar(`Desativar "${p.nome}"? Ele some do site, mas continua salvo aqui.`, "Desativar"))) return;
    try {
      await api(`/admin/produtos/${p.id}/ativo`, { metodo: "PATCH", corpo: { ativo: !p.ativo } });
      avisar(p.ativo ? "Produto desativado." : "Produto ativado. Já aparece no site.");
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  async function alternarDestaque(p: ProdutoAdmin) {
    try {
      await api(`/admin/produtos/${p.id}/destaque`, { metodo: "PATCH", corpo: { destaque: !p.destaque } });
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  async function duplicar(p: ProdutoAdmin) {
    try {
      const copia = await api<ProdutoAdmin>(`/admin/produtos/${p.id}/duplicar`, { metodo: "POST" });
      avisar("Cópia criada (desativada). Revise e ative quando estiver pronta.");
      router.push(`/admin/produtos/${copia.id}/`);
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  const nomeCategoria = (slug: string) => categorias.find((c) => c.slug === slug)?.nome ?? slug;

  return (
    <>
      <Titulo titulo="Produtos" texto="Produto desativado some do site, mas não é apagado.">
        {!somenteLeitura && <Link href="/admin/produtos/novo/" className="btn-escuro">+ Novo produto</Link>}
      </Titulo>

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, marca ou endereço" className="campo" aria-label="Buscar produto" />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="campo" aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
        </select>
        <select value={situacao} onChange={(e) => setSituacao(e.target.value)} className="campo" aria-label="Situação">
          <option value="">Ativos e inativos</option>
          <option value="true">Só ativos</option>
          <option value="false">Só inativos</option>
        </select>
      </div>

      {lista === null ? (
        erroCarga ? (
          <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="font-bold text-red-700">{erroCarga}</p>
            <button type="button" onClick={() => carregar()} className="btn-escuro text-sm">Tentar novamente</button>
          </div>
        ) : (
          <p className="text-tinta/60">Carregando…</p>
        )
      ) : lista.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-mata/20 p-10 text-center text-tinta/60">Nenhum produto encontrado.</p>
      ) : (
        <ul className="space-y-3">
          {lista.map((p) => (
            <li key={p.id} className={`flex flex-wrap items-center gap-4 rounded-2xl bg-white p-3 ring-1 ring-mata/10 sm:flex-nowrap ${p.ativo ? "" : "opacity-60"}`}>
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-mata to-folha">
                {p.imagem ? <Image src={p.imagem} alt="" fill sizes="64px" className="object-cover" /> : <Icone nome={p.icone} className="m-4 size-8 text-white/80" />}
              </div>
              <div className="min-w-0 flex-1">
                {somenteLeitura ? (
                  <p className="font-extrabold">{p.nome}</p>
                ) : (
                  <Link href={`/admin/produtos/${p.id}/`} className="font-extrabold hover:text-folha">{p.nome}</Link>
                )}
                <p className="truncate text-xs text-tinta/60">{nomeCategoria(p.categoria)} · {p.marca} · /produtos/{p.slug}/</p>
                <p className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className={`rounded-full px-2 py-0.5 ${p.ativo ? "bg-broto/40 text-mata" : "bg-palha text-tinta/70"}`}>{p.ativo ? "Ativo" : "Inativo"}</span>
                  {p.destaque && <span className="rounded-full bg-agua/15 px-2 py-0.5 text-anil">Destaque</span>}
                </p>
              </div>
              {!somenteLeitura && (
                <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
                  <button type="button" onClick={() => alternarDestaque(p)} className="btn bg-palha !px-3 !py-2 text-xs text-tinta hover:bg-areia" aria-pressed={p.destaque}>{p.destaque ? "★ Destaque" : "☆ Destacar"}</button>
                  <button type="button" onClick={() => duplicar(p)} className="btn bg-palha !px-3 !py-2 text-xs text-tinta hover:bg-areia">Duplicar</button>
                  <button type="button" onClick={() => alternarAtivo(p)} className="btn bg-palha !px-3 !py-2 text-xs text-tinta hover:bg-areia">{p.ativo ? "Desativar" : "Ativar"}</button>
                  <Link href={`/admin/produtos/${p.id}/`} className="btn-escuro !px-4 !py-2 text-xs">Editar</Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
