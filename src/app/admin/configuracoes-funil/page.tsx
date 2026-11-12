"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";

type Expediente = { dia: number; inicio: string; fim: string };
type Configuracao = { validadePropostaDias: number; esfriandoHoras: number; semRespostaDias: number; retencaoMeses: number; expediente: Expediente[]; versao: number };

const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

/** Prazos do funil e expediente (horas úteis do alerta "Esfriando"). Só ADMIN, conferido na API. */
export default function ConfiguracoesFunil() {
  const { sessao, avisar } = usePainel();
  const [c, setC] = useState<Configuracao | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => { api<Configuracao>("/admin/crm/configuracao").then(setC).catch((e) => avisar(mensagemDe(e), "erro")); }, [avisar]);

  if (sessao && sessao.perfil !== "ADMIN") return <p className="text-tinta/60">Só administradores mudam as configurações do funil.</p>;
  if (!c) return <p className="text-tinta/60">Carregando…</p>;

  const dia = (n: number) => c.expediente.find((e) => e.dia === n);
  function mudarDia(n: number, mudanca: Partial<Expediente> | null) {
    setC((x) => {
      if (!x) return x;
      const resto = x.expediente.filter((e) => e.dia !== n);
      if (mudanca === null) return { ...x, expediente: resto };
      const atual = x.expediente.find((e) => e.dia === n) ?? { dia: n, inicio: "07:30", fim: "18:00" };
      return { ...x, expediente: [...resto, { ...atual, ...mudanca }].sort((a, b) => a.dia - b.dia) };
    });
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!c) return;
    if (c.expediente.length === 0) return setErros({ expediente: "marque pelo menos um dia de expediente" });
    if (c.expediente.some((x) => x.inicio >= x.fim)) return setErros({ expediente: "o início precisa ser antes do fim" });
    setErros({});
    setOcupado(true);
    try {
      setC(await api<Configuracao>("/admin/crm/configuracao", { metodo: "PUT", corpo: c }));
      avisar("Configurações salvas.");
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setOcupado(false);
    }
  }

  const numero = (campo: keyof Omit<Configuracao, "expediente" | "versao">, rotulo: string, ajuda: string, min: number, max: number) => (
    <Campo rotulo={rotulo} erro={erros[campo]} ajuda={ajuda}>
      <input type="number" min={min} max={max} value={c[campo]} onChange={(e) => setC({ ...c, [campo]: Number(e.target.value) })} className="campo" />
    </Campo>
  );

  return (
    <>
      <Titulo titulo="Configurações do funil" texto="Prazos dos alertas e o expediente da equipe. Valem para todos os vendedores." />
      <form onSubmit={salvar} noValidate className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="rotulo text-folha">Prazos</p>
          {numero("validadePropostaDias", "Validade padrão da proposta (dias)", "Sugestão ao registrar a proposta; o vendedor pode mudar.", 1, 90)}
          {numero("esfriandoHoras", "Alerta \"Esfriando\" (horas úteis)", "Orçamento novo sem ninguém assumir por mais tempo que isso.", 1, 72)}
          {numero("semRespostaDias", "Alerta \"Sem resposta\" (dias)", "Proposta enviada parada por mais tempo que isso.", 1, 60)}
          {numero("retencaoMeses", "Guardar pedido do site sem venda (meses)", "Depois disso, quem só pediu orçamento e não aceitou promoções é anonimizado (LGPD).", 3, 60)}
        </section>
        <section className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="rotulo text-folha">Expediente</p>
          <p className="text-xs text-tinta/60">O alerta “Esfriando” só conta o tempo dentro destes horários.</p>
          {DIAS.map((nome, i) => {
            const n = i + 1;
            const d = dia(n);
            return (
              <div key={n} className="flex flex-wrap items-center gap-3">
                <label className="flex w-28 items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={!!d} onChange={(e) => mudarDia(n, e.target.checked ? {} : null)} className="size-4 accent-folha" /> {nome}
                </label>
                {d && (
                  <>
                    <input type="time" aria-label={`${nome}: abre`} value={d.inicio} onChange={(e) => mudarDia(n, { inicio: e.target.value })} className="campo !w-auto !py-1.5" />
                    <span className="text-sm text-tinta/50">até</span>
                    <input type="time" aria-label={`${nome}: fecha`} value={d.fim} onChange={(e) => mudarDia(n, { fim: e.target.value })} className="campo !w-auto !py-1.5" />
                  </>
                )}
              </div>
            );
          })}
          {erros.expediente && <p className="text-xs font-semibold text-red-700">{erros.expediente}</p>}
        </section>
        <div className="lg:col-span-2">
          <button type="submit" disabled={ocupado} className="btn-escuro disabled:opacity-60">{ocupado ? "Salvando…" : "Salvar configurações"}</button>
        </div>
      </form>
    </>
  );
}
