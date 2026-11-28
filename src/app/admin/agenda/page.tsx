"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { dataHoraBr, telefone } from "../_lib/crm";

type Tipo = "VISITA" | "ENTREGA" | "INSTALACAO" | "OUTRO";
type Compromisso = {
  id: number; clienteId: number; clienteNome: string; whatsapp: string; orcamentoId: number | null;
  vendedorNome: string | null; tipo: Tipo; quando: string; observacao: string | null; status: string;
};
type ClienteResumo = { id: number; nome: string; whatsapp: string };

const TIPOS: Record<Tipo, string> = { VISITA: "Visita técnica", ENTREGA: "Entrega", INSTALACAO: "Instalação", OUTRO: "Outro" };

/** Agenda: visitas, entregas e instalações da equipe, ligadas a um cliente. */
export default function Agenda() {
  const { avisar, confirmar } = usePainel();
  const [lista, setLista] = useState<Compromisso[] | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [clientes, setClientes] = useState<ClienteResumo[]>([]);
  const [form, setForm] = useState({ clienteId: "", tipo: "VISITA" as Tipo, quando: "", observacao: "" });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    setErroCarga(null);
    api<Compromisso[]>("/admin/crm/agenda")
      .then(setLista)
      .catch((e) => {
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    if (form.clienteId || busca.trim().length < 2) { setClientes([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api<ClienteResumo[]>(`/admin/crm/clientes?busca=${encodeURIComponent(busca)}`, { signal: ctrl.signal })
        .then((dados) => { if (!ctrl.signal.aborted) setClientes(dados); })
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [busca, form.clienteId]);

  async function agendar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    if (!form.clienteId) return setErros({ clienteId: "escolha o cliente" });
    if (!form.quando) return setErros({ quando: "informe a data e hora" });
    setSalvando(true);
    try {
      await api("/admin/crm/agenda", {
        metodo: "POST",
        corpo: { clienteId: Number(form.clienteId), tipo: form.tipo, quando: new Date(form.quando).toISOString(), observacao: form.observacao },
      });
      avisar("Compromisso agendado.");
      setForm({ clienteId: "", tipo: "VISITA", quando: "", observacao: "" });
      setBusca(""); setClientes([]);
      carregar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  async function mudar(c: Compromisso, status: "FEITO" | "CANCELADO") {
    const rotulo = status === "FEITO" ? "concluir" : "cancelar";
    if (!(await confirmar(`Quer ${rotulo} o compromisso com ${c.clienteNome}?`, status === "FEITO" ? "Concluir" : "Cancelar"))) return;
    try {
      await api(`/admin/crm/agenda/${c.id}/status`, { metodo: "POST", corpo: { status } });
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  return (
    <>
      <Titulo titulo="Agenda" texto="Visitas técnicas, entregas e instalações marcadas com os clientes." />
      <div className="grid gap-6 lg:grid-cols-[24rem_1fr]">
        <form onSubmit={agendar} className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="rotulo text-folha">Novo compromisso</p>
          <Campo rotulo="Cliente" erro={erros.clienteId}>
            <input value={busca} onChange={(e) => { setBusca(e.target.value); setForm({ ...form, clienteId: "" }); }} className="campo" placeholder="Buscar por nome ou WhatsApp…" />
            {clientes.length > 0 && !form.clienteId && (
              <div className="mt-1 max-h-40 overflow-y-auto rounded-xl ring-1 ring-mata/10">
                {clientes.map((c) => (
                  <button key={c.id} type="button" onClick={() => { setForm({ ...form, clienteId: String(c.id) }); setBusca(c.nome); setClientes([]); }}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-palha">{c.nome} <span className="text-tinta/50">{telefone(c.whatsapp)}</span></button>
                ))}
              </div>
            )}
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Tipo">
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as Tipo })} className="campo">
                {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Quando" erro={erros.quando}>
              <input type="datetime-local" value={form.quando} onChange={(e) => setForm({ ...form, quando: e.target.value })} className="campo" />
            </Campo>
          </div>
          <Campo rotulo="Observação (opcional)">
            <textarea value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} rows={2} className="campo resize-none" />
          </Campo>
          <button type="submit" disabled={salvando} className="btn-escuro w-full">{salvando ? "Agendando…" : "Agendar"}</button>
        </form>

        <section className="space-y-3">
          {lista === null && (
            erroCarga ? (
              <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
                <p className="font-bold text-red-700">{erroCarga}</p>
                <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
              </div>
            ) : (
              <p className="text-tinta/60">Carregando…</p>
            )
          )}
          {lista?.length === 0 && <p className="rounded-3xl bg-white p-6 text-sm text-tinta/60 ring-1 ring-mata/10">Nada agendado. 👍</p>}
          {lista?.map((c) => (
            <article key={c.id} className="rounded-3xl bg-white p-5 ring-1 ring-mata/10">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="rotulo text-folha">{TIPOS[c.tipo]}</p>
                  <p className="truncate text-lg font-extrabold">{c.clienteNome}</p>
                  <p className="text-sm text-tinta/60">{dataHoraBr(c.quando)} · {telefone(c.whatsapp)}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => mudar(c, "FEITO")} className="btn bg-white !px-3 !py-1.5 text-xs text-folha ring-1 ring-mata/15 hover:bg-palha">Concluir</button>
                  <button type="button" onClick={() => mudar(c, "CANCELADO")} className="text-xs font-bold text-red-600 hover:underline">Cancelar</button>
                </div>
              </div>
              {c.observacao && <p className="mt-2 text-sm text-tinta/70">{c.observacao}</p>}
              {c.vendedorNome && <p className="mt-1 text-xs text-tinta/50">Responsável: {c.vendedorNome}</p>}
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
