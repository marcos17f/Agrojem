"use client";

import { useCallback, useEffect, useState } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import { dataBr, diaLoja, reais, telefone, FRENTES } from "../_lib/crm";
import type { Frente, Status } from "../_lib/crm";

type Lembrete = {
  orcamentoId: number; versao: number; clienteNome: string; whatsapp: string; frente: Frente;
  validade: string; valorProposta: number; diasParado: number; status: Status; mensagemSugerida: string;
};

/** Lembretes & Disparos: propostas paradas esperando resposta, com follow-up pronto pra enviar. */
export default function Lembretes() {
  const { avisar } = usePainel();
  const [lista, setLista] = useState<Lembrete[] | null>(null);
  const [enviando, setEnviando] = useState<number | null>(null);

  const carregar = useCallback(() => {
    api<Lembrete[]>("/admin/crm/lembretes").then(setLista).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);

  async function enviar(l: Lembrete) {
    setEnviando(l.orcamentoId);
    try {
      await api(`/admin/crm/orcamentos/${l.orcamentoId}/lembrete`, { metodo: "POST", corpo: { versao: l.versao } });
      avisar(`Lembrete enviado para ${l.clienteNome}.`);
      carregar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    } finally {
      setEnviando(null);
    }
  }

  const hoje = diaLoja();
  const vencida = (d: string) => d.slice(0, 10) < hoje;

  return (
    <>
      <Titulo titulo="Lembretes & Disparos" texto="Propostas esperando resposta. Mande um follow-up no WhatsApp antes de a validade vencer." />
      {lista === null && <p className="text-tinta/60">Carregando…</p>}
      {lista?.length === 0 && <p className="rounded-3xl bg-white p-6 text-sm text-tinta/60 ring-1 ring-mata/10">Nenhuma proposta em aberto no momento. 👍</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {lista?.map((l) => (
          <article key={l.orcamentoId} className="flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-mata/10">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold">{l.clienteNome}</p>
                <p className="text-sm text-tinta/60">{FRENTES[l.frente]} · {telefone(l.whatsapp)}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${vencida(l.validade) ? "bg-red-100 text-red-700" : "bg-palha text-tinta/70"}`}>
                {vencida(l.validade) ? "Vencida" : `Vale até ${dataBr(l.validade)}`}
              </span>
            </div>
            <p className="text-sm text-tinta/70">Proposta de <b>{reais(l.valorProposta)}</b> · parada há {l.diasParado} {l.diasParado === 1 ? "dia" : "dias"}.</p>
            <p className="rounded-2xl bg-palha/60 p-3 text-sm text-tinta/80">{l.mensagemSugerida}</p>
            <button type="button" onClick={() => enviar(l)} disabled={enviando === l.orcamentoId} className="btn-zap self-start !px-4 !py-2 text-sm">
              {enviando === l.orcamentoId ? "Enviando…" : "Enviar lembrete"}
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
