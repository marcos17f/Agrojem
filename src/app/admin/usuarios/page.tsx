"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaUsuario, type UsuarioForm } from "../_lib/esquemas";
import type { UsuarioAdmin } from "../_lib/tipos";
import { FRENTES, LISTA_FRENTES, PERFIS } from "../_lib/crm";

const vazio: UsuarioForm = { nome: "", email: "", senha: "", perfil: "EDITOR", frentes: [], ativo: true };

/** Só ADMIN. Ninguém é apagado: desativar corta o acesso na hora (a API confere a cada requisição). */
export default function UsuariosAdmin() {
  const { avisar, sessao } = usePainel();
  const [lista, setLista] = useState<UsuarioAdmin[]>([]);
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<UsuarioForm>(vazio);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    api<UsuarioAdmin[]>("/admin/usuarios").then(setLista).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(carregar, [carregar]);

  if (sessao && sessao.perfil !== "ADMIN") return <p className="text-tinta/60">Só administradores gerenciam usuários.</p>;

  function editar(u: UsuarioAdmin | null) {
    setEditando(u?.id ?? null);
    setForm(u ? { nome: u.nome, email: u.email, senha: "", perfil: u.perfil, frentes: u.frentes, ativo: u.ativo } : vazio);
    setErros({});
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const dados = esquemaUsuario.safeParse(form);
    if (!dados.success) return setErros(errosDe(dados.error));
    if ((!editando || form.senha) && form.senha.length < 10) return setErros({ senha: "a senha precisa ter pelo menos 10 caracteres" });
    setSalvando(true);
    try {
      await api(editando ? `/admin/usuarios/${editando}` : "/admin/usuarios", { metodo: editando ? "PUT" : "POST", corpo: dados.data });
      avisar(editando ? "Usuário salvo." : "Usuário criado. Passe o e-mail e a senha para a pessoa.");
      editar(null);
      carregar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Titulo titulo="Usuários" texto="Administrador: tudo. Gerente: funil, equipe, catálogo e relatórios. Vendedor: funil e clientes das frentes dele. Financeiro: caixa e relatórios. Editor: produtos, categorias e promoções." />
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-3">
          {lista.map((u) => (
            <li key={u.id} className={`flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-mata/10 ${u.ativo ? "" : "opacity-60"}`}>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{u.nome}</p>
                <p className="truncate text-xs text-tinta/60">{u.email}</p>
              </div>
              <span className="rounded-full bg-areia px-3 py-1 text-xs font-bold">{PERFIS[u.perfil]}{u.frentes.length > 0 ? ` · ${u.frentes.map((f) => FRENTES[f]).join(", ")}` : ""}{u.ativo ? "" : " · inativo"}</span>
              <button type="button" onClick={() => editar(u)} className="btn bg-palha !px-4 !py-2 text-xs text-tinta hover:bg-areia">Editar</button>
            </li>
          ))}
        </ul>

        <form onSubmit={salvar} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10 lg:sticky lg:top-6">
          <p className="rotulo text-folha">{editando ? "Editar usuário" : "Novo usuário"}</p>
          <Campo rotulo="Nome" erro={erros.nome}>
            <input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} className="campo" />
          </Campo>
          <Campo rotulo="E-mail" erro={erros.email}>
            <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="campo" autoComplete="off" />
          </Campo>
          <Campo rotulo={editando ? "Nova senha (vazio = mantém)" : "Senha"} erro={erros.senha} ajuda="Mínimo de 10 caracteres.">
            <input type="password" value={form.senha} onChange={(e) => setForm((f) => ({ ...f, senha: e.target.value }))} className="campo" autoComplete="new-password" />
          </Campo>
          <Campo rotulo="Perfil" erro={erros.perfil}>
            <select value={form.perfil} onChange={(e) => setForm((f) => ({ ...f, perfil: e.target.value as UsuarioForm["perfil"] }))} className="campo">
              <option value="VENDEDOR">Vendedor</option>
              <option value="GERENTE">Gerente</option>
              <option value="FINANCEIRO">Financeiro</option>
              <option value="EDITOR">Editor</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </Campo>
          {form.perfil !== "EDITOR" && form.perfil !== "FINANCEIRO" && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold text-tinta/80">Frentes que atende {(form.perfil === "ADMIN" || form.perfil === "GERENTE") && <span className="font-normal text-tinta/55">(opcional)</span>}</legend>
              {LISTA_FRENTES.map((fr) => (
                <label key={fr} className="flex items-center gap-3 text-sm">
                  <input type="checkbox" checked={form.frentes.includes(fr)} className="size-4 accent-folha"
                    onChange={(e) => setForm((f) => ({ ...f, frentes: e.target.checked ? [...f.frentes, fr] : f.frentes.filter((x) => x !== fr) }))} /> {FRENTES[fr]}
                </label>
              ))}
              {erros.frentes && <span className="block text-xs font-semibold text-red-700">{erros.frentes}</span>}
            </fieldset>
          )}
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={form.ativo} onChange={(e) => setForm((f) => ({ ...f, ativo: e.target.checked }))} className="size-4 accent-folha" /> Ativo (pode entrar no painel)
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={salvando} className="btn-escuro flex-1">{salvando ? "Salvando…" : editando ? "Salvar" : "Criar"}</button>
            {editando && <button type="button" onClick={() => editar(null)} className="btn bg-palha text-tinta">Cancelar</button>}
          </div>
        </form>
      </div>
    </>
  );
}
