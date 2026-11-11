"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaCategoria, gerarSlug, type CategoriaForm } from "../_lib/esquemas";
import type { CategoriaAdmin } from "../_lib/tipos";
import { FRENTES, LISTA_FRENTES, type Frente } from "../_lib/crm";

const vazio = { slug: "", nome: "", descricao: "", ordem: 0, frente: "" } as unknown as CategoriaForm; // frente vazia: a pessoa escolhe

export default function CategoriasAdmin() {
  const { avisar, confirmar } = usePainel();
  const [lista, setLista] = useState<CategoriaAdmin[]>([]);
  const [editando, setEditando] = useState<string | null>(null); // slug em edição; null = nova
  const [form, setForm] = useState<CategoriaForm>(vazio);
  const [erros, setErros] = useState<Record<string, string>>({});

  const carregar = useCallback(() => {
    api<CategoriaAdmin[]>("/admin/categorias").then(setLista).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(carregar, [carregar]);

  function editar(c: CategoriaAdmin | null) {
    setEditando(c?.slug ?? null);
    setForm(c ? { slug: c.slug, nome: c.nome, descricao: c.descricao, ordem: c.ordem, frente: c.frente } : { ...vazio, ordem: lista.length });
    setErros({});
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const dados = esquemaCategoria.safeParse(form);
    if (!dados.success) return setErros(errosDe(dados.error));
    try {
      await api(editando ? `/admin/categorias/${editando}` : "/admin/categorias", { metodo: editando ? "PUT" : "POST", corpo: dados.data });
      avisar(editando ? "Categoria salva." : "Categoria criada.");
      editar(null);
      carregar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    }
  }

  async function apagar(c: CategoriaAdmin) {
    if (!(await confirmar(`Apagar a categoria "${c.nome}"?`, "Apagar"))) return;
    try {
      await api(`/admin/categorias/${c.slug}`, { metodo: "DELETE" });
      avisar("Categoria apagada.");
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  return (
    <>
      <Titulo titulo="Categorias" texto="A ordem aqui é a ordem dos filtros no catálogo do site." />
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-3">
          {lista.map((c) => (
            <li key={c.slug} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-mata/10">
              <span className="grid size-9 place-items-center rounded-full bg-areia text-sm font-bold">{c.ordem}</span>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{c.nome} {c.protegida && <span className="ml-1 rounded-full bg-palha px-2 py-0.5 text-[10px] font-bold text-tinta/70" title="Usada por páginas fixas do site">fixa</span>}</p>
                <p className="text-xs text-tinta/60">{c.descricao} · <span className="font-semibold">{FRENTES[c.frente]}</span></p>
              </div>
              <button type="button" onClick={() => editar(c)} className="btn bg-palha !px-4 !py-2 text-xs text-tinta hover:bg-areia">Editar</button>
              {!c.protegida && <button type="button" onClick={() => apagar(c)} className="btn bg-palha !px-4 !py-2 text-xs text-red-700 hover:bg-areia">Apagar</button>}
            </li>
          ))}
        </ul>

        <form onSubmit={salvar} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10 lg:sticky lg:top-6">
          <p className="rotulo text-folha">{editando ? "Editar categoria" : "Nova categoria"}</p>
          <Campo rotulo="Nome" erro={erros.nome}>
            <input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value, slug: editando ? f.slug : gerarSlug(e.target.value) }))} className="campo" maxLength={80} />
          </Campo>
          <Campo rotulo="Endereço (filtro)" erro={erros.slug} ajuda={editando ? "Não muda depois de criada." : `/produtos/?categoria=${form.slug || "…"}`}>
            <input value={form.slug} disabled={!!editando} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="campo font-mono disabled:opacity-60" />
          </Campo>
          <Campo rotulo="Descrição" erro={erros.descricao}>
            <textarea value={form.descricao} onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))} className="campo min-h-20" maxLength={300} />
          </Campo>
          <Campo rotulo="Frente" erro={erros.frente} ajuda="Vendedores desta frente recebem os orçamentos destes produtos.">
            <select value={form.frente} onChange={(e) => setForm((f) => ({ ...f, frente: e.target.value as Frente }))} className="campo">
              <option value="" disabled>Escolha…</option>
              {LISTA_FRENTES.map((fr) => <option key={fr} value={fr}>{FRENTES[fr]}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Ordem" erro={erros.ordem}>
            <input type="number" min={0} value={form.ordem} onChange={(e) => setForm((f) => ({ ...f, ordem: Number(e.target.value) }))} className="campo" />
          </Campo>
          <div className="flex gap-2">
            <button type="submit" className="btn-escuro flex-1">{editando ? "Salvar" : "Criar"}</button>
            {editando && <button type="button" onClick={() => editar(null)} className="btn bg-palha text-tinta">Cancelar</button>}
          </div>
        </form>
      </div>
    </>
  );
}
