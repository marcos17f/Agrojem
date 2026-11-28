"use client";

import { useEffect, useMemo, useState } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import type { Metricas } from "../_lib/tipos";

const PERIODOS = [30, 90, 365] as const;
const ORIGENS: Record<string, string> = {
  botao_flutuante: "Botão flutuante",
  produto: "Página de produto",
  orcamento: "Lista de orçamento",
  form_projeto: "Formulário de projeto",
  promocao: "Promoções",
  cabecalho: "Cabeçalho",
  pagina: "Outros links do site",
};
const SETORES: Record<string, string> = { drones: "Drones e peças", irrigacao: "Irrigação", geral: "Geral", nao_informado: "Não informado" };

/** Últimos N dias (AAAA-MM-DD, fuso da loja), para o gráfico mostrar também os dias sem clique. */
function dias(n: number): string[] {
  const hoje = new Date(new Date().toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" }) + "T12:00:00");
  return Array.from({ length: n }, (_, i) => new Date(hoje.getTime() - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

export default function MetricasAdmin() {
  const { avisar } = usePainel();
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]>(30);
  const [dados, setDados] = useState<Metricas | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setDados(null);
    setErroCarga(null);
    api<Metricas>(`/admin/metricas?dias=${periodo}`, { signal: ctrl.signal })
      .then((d) => {
        if (!ctrl.signal.aborted) setDados(d);
      })
      .catch((e) => {
        if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
    return () => ctrl.abort();
  }, [periodo, tentativa, avisar]);

  const serie = useMemo(() => {
    const porDia = new Map(dados?.porDia.map((d) => [d.chave, d.cliques]));
    return dias(periodo).map((d) => ({ dia: d, cliques: porDia.get(d) ?? 0 }));
  }, [dados, periodo]);
  const maximo = Math.max(1, ...serie.map((s) => s.cliques));

  return (
    <>
      <Titulo titulo="Métricas" texto="Cliques nos botões de WhatsApp do site. Contagem própria, sem dado pessoal de quem clicou.">
        <div role="group" aria-label="Período" className="flex rounded-full bg-white p-1 ring-1 ring-mata/10">
          {PERIODOS.map((p) => (
            <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)}
              className={`rounded-full px-4 py-2 text-xs font-bold ${periodo === p ? "bg-mata text-white" : "text-tinta/70"}`}>{p} dias</button>
          ))}
        </div>
        <a href={`/api/v1/admin/metricas.csv/?dias=${periodo}`} download className="btn bg-palha text-tinta hover:bg-white">Exportar CSV</a>
      </Titulo>

      {!dados ? (
        erroCarga ? (
          <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="font-bold text-red-700">{erroCarga}</p>
            <button type="button" onClick={() => setTentativa((n) => n + 1)} className="btn-escuro text-sm">Tentar novamente</button>
          </div>
        ) : (
          <p className="text-tinta/60">Carregando…</p>
        )
      ) : (
        <div className="space-y-6">
          <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
            <p className="rotulo text-folha">Cliques por dia</p>
            <p className="titulo mt-2 text-5xl text-mata">{dados.total.toLocaleString("pt-BR")} <span className="font-sans text-base normal-case tracking-normal text-tinta/60">cliques em {periodo} dias</span></p>
            <div className="mt-6 flex h-40 items-end gap-px" role="img" aria-label={`Gráfico de cliques por dia nos últimos ${periodo} dias`}>
              {serie.map((s) => (
                <div key={s.dia} title={`${s.dia.split("-").reverse().join("/")}: ${s.cliques}`} className="min-w-0 flex-1 rounded-t bg-folha/80 hover:bg-broto"
                  style={{ height: `${Math.max(s.cliques ? 4 : 1, (s.cliques / maximo) * 100)}%`, opacity: s.cliques ? 1 : 0.25 }} />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-tinta/50">
              <span>{serie[0]?.dia.split("-").reverse().slice(0, 2).join("/")}</span>
              <span>hoje</span>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Barras titulo="Por origem" itens={dados.porOrigem.map((o) => ({ rotulo: ORIGENS[o.chave] ?? o.chave, valor: o.cliques }))} />
            <Barras titulo="Por setor" itens={dados.porSetor.map((o) => ({ rotulo: SETORES[o.chave] ?? o.chave, valor: o.cliques }))} />
          </div>

          <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
            <p className="rotulo text-folha">Produtos mais pedidos</p>
            {dados.produtos.length === 0 ? (
              <p className="mt-4 text-sm text-tinta/60">Nenhum produto pedido no período.</p>
            ) : (
              <table className="mt-4 w-full text-sm">
                <thead><tr className="text-left text-xs text-tinta/55"><th className="pb-2 font-semibold">Produto</th><th className="pb-2 text-right font-semibold">Pedidos</th></tr></thead>
                <tbody>
                  {dados.produtos.map((p) => (
                    <tr key={p.slug} className="border-t border-mata/5"><td className="py-2">{p.nome}</td><td className="py-2 text-right font-bold tabular-nums">{p.cliques}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function Barras({ titulo, itens }: { titulo: string; itens: { rotulo: string; valor: number }[] }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
      <p className="rotulo text-folha">{titulo}</p>
      {itens.length === 0 && <p className="mt-4 text-sm text-tinta/60">Sem cliques no período.</p>}
      <ul className="mt-4 space-y-3">
        {itens.map((i) => (
          <li key={i.rotulo}>
            <div className="flex justify-between text-sm"><span>{i.rotulo}</span><span className="font-bold tabular-nums">{i.valor}</span></div>
            <div className="mt-1 h-2 rounded-full bg-areia"><div className="h-full rounded-full bg-folha" style={{ width: `${(i.valor / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
