"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { dataBr, diaLoja, lerReais, reais } from "../_lib/crm";

type Tipo = "FIXA" | "VARIAVEL";
type Resumo = { receita: number; despesasFixas: number; despesasVariaveis: number; despesas: number; lucro: number; margem: number | null; vendas: number; ticketMedio: number };
type Lancamento = { id: number; descricao: string; valor: number; tipo: Tipo; data: string };
type Painel = { resumo: Resumo; lancamentos: Lancamento[] };

const hojeMes = () => diaLoja().slice(0, 7);

/** Financeiro & Caixa: receita das vendas ganhas menos as despesas lançadas. ADMIN e FINANCEIRO. */
export default function Financeiro() {
  const { sessao, avisar, confirmar } = usePainel();
  const [mes, setMes] = useState(hojeMes);
  const [dados, setDados] = useState<Painel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [form, setForm] = useState(() => ({ descricao: "", valor: "", tipo: "VARIAVEL" as Tipo, data: diaLoja() }));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const ctrlRef = useRef<AbortController | null>(null);

  const carregar = useCallback(() => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setCarregando(true);
    setErroCarga(null);
    api<Painel>(`/admin/financeiro?mes=${mes}`, { signal: ctrl.signal })
      .then((p) => {
        if (!ctrl.signal.aborted) {
          setDados(p);
          setCarregando(false);
        }
      })
      .catch((e) => {
        if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
        const msg = mensagemDe(e);
        setErroCarga(msg);
        setCarregando(false);
        avisar(msg, "erro");
      });
  }, [mes, avisar]);
  useEffect(() => {
    carregar();
    return () => ctrlRef.current?.abort();
  }, [carregar]);

  if (sessao && sessao.perfil !== "ADMIN" && sessao.perfil !== "FINANCEIRO") {
    return <p className="text-tinta/60">Só administradores e o financeiro veem esta área.</p>;
  }

  async function lancar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    const valor = lerReais(form.valor);
    if (!Number.isFinite(valor) || valor <= 0) {
      return setErros({ valor: "informe um valor maior que zero" });
    }
    setSalvando(true);
    try {
      await api("/admin/financeiro/lancamentos", { metodo: "POST", corpo: { ...form, valor } });
      avisar("Despesa lançada.");
      setForm({ ...form, descricao: "", valor: "" });
      carregar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(l: Lancamento) {
    if (!(await confirmar(`Excluir a despesa "${l.descricao}"?`, "Excluir"))) return;
    try {
      await api(`/admin/financeiro/lancamentos/${l.id}`, { metodo: "DELETE" });
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  const r = dados?.resumo;

  return (
    <>
      <Titulo titulo="Financeiro & Caixa" texto="Receita das vendas ganhas no mês menos as despesas lançadas.">
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês de referência" className="campo !w-auto" />
      </Titulo>

      {erroCarga && !dados && (
        <div role="alert" className="mb-6 max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
        </div>
      )}

      {carregando && <p className="mb-4 text-sm text-tinta/60">Carregando dados do mês…</p>}

      {r && (
        <section className={`mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 ${carregando ? "opacity-60" : ""}`}>
          <Tile rotulo="Receita (vendas)" valor={reais(r.receita)} />
          <Tile rotulo="Despesas" valor={reais(r.despesas)} sub={`Fixas ${reais(r.despesasFixas)} · Var. ${reais(r.despesasVariaveis)}`} />
          <Tile rotulo={r.lucro >= 0 ? "Lucro" : "Prejuízo"} valor={reais(r.lucro)} destaque={r.lucro >= 0 ? "verde" : "vermelho"} />
          <Tile rotulo="Margem" valor={r.margem == null ? "—" : `${r.margem}%`} />
          <Tile rotulo="Vendas / Ticket" valor={String(r.vendas)} sub={`ticket ${reais(r.ticketMedio)}`} />
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <form onSubmit={lancar} className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="rotulo text-folha">Nova despesa</p>
          <Campo rotulo="Descrição" erro={erros.descricao}>
            <input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="campo" placeholder="Ex.: Combustível da visita" />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Valor (R$)" erro={erros.valor}>
              <input value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} inputMode="decimal" className="campo" placeholder="0,00" />
            </Campo>
            <Campo rotulo="Tipo">
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as Tipo })} className="campo">
                <option value="VARIAVEL">Variável</option>
                <option value="FIXA">Fixa</option>
              </select>
            </Campo>
          </div>
          <Campo rotulo="Data" erro={erros.data}>
            <input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} className="campo" />
          </Campo>
          <button type="submit" disabled={salvando} className="btn-escuro w-full">{salvando ? "Lançando…" : "Lançar despesa"}</button>
        </form>

        <section className="rounded-3xl bg-white p-2 ring-1 ring-mata/10">
          {dados?.lancamentos.length === 0 && <p className="p-4 text-sm text-tinta/60">Nenhuma despesa neste mês.</p>}
          <ul className="divide-y divide-mata/10">
            {dados?.lancamentos.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.tipo === "FIXA" ? "bg-palha text-tinta/70" : "bg-amber-100 text-amber-700"}`}>{l.tipo === "FIXA" ? "Fixa" : "Var."}</span>
                <span className="flex-1">{l.descricao}<span className="block text-xs text-tinta/55">{dataBr(l.data)}</span></span>
                <span className="font-bold tabular-nums">{reais(l.valor)}</span>
                <button type="button" onClick={() => excluir(l)} aria-label="Excluir" className="text-xs font-bold text-red-600 hover:underline">excluir</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

function Tile({ rotulo, valor, sub, destaque }: { rotulo: string; valor: string; sub?: string; destaque?: "verde" | "vermelho" }) {
  const cor = destaque === "verde" ? "text-folha" : destaque === "vermelho" ? "text-red-600" : "text-tinta";
  return (
    <div className="rounded-3xl bg-white p-4 ring-1 ring-mata/10">
      <p className="text-[11px] font-bold uppercase tracking-wider text-tinta/50">{rotulo}</p>
      <p className={`mt-1 text-xl font-extrabold tabular-nums ${cor}`}>{valor}</p>
      {sub && <p className="mt-0.5 text-xs text-tinta/55">{sub}</p>}
    </div>
  );
}
