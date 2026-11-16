"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import { dataHoraBr, telefone } from "../_lib/crm";

type Conversa = { clienteId: number; nome: string; whatsapp: string; ultimoTexto: string; ultimoEm: string; naoLidas: number };
type Mensagem = { entrada: boolean; texto: string; em: string };

/** Caixa de WhatsApp: conversas à esquerda, histórico e resposta à direita. Recebe pelo webhook, responde pela Evolution. */
export default function Mensagens() {
  const { avisar } = usePainel();
  const [conversas, setConversas] = useState<Conversa[] | null>(null);
  const [atual, setAtual] = useState<Conversa | null>(null);
  const [historico, setHistorico] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(() => {
    api<Conversa[]>("/admin/crm/conversas").then(setConversas).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);

  async function abrir(c: Conversa) {
    setAtual(c);
    setHistorico([]);
    try {
      setHistorico(await api<Mensagem[]>(`/admin/crm/conversas/${c.clienteId}`));
      if (c.naoLidas > 0) carregar(); // some o badge de não lidas
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  async function responder(e: FormEvent) {
    e.preventDefault();
    if (!atual || !texto.trim()) return;
    setEnviando(true);
    try {
      await api(`/admin/crm/conversas/${atual.clienteId}`, { metodo: "POST", corpo: { texto: texto.trim() } });
      setTexto("");
      setHistorico(await api<Mensagem[]>(`/admin/crm/conversas/${atual.clienteId}`));
      carregar();
    } catch (err) {
      avisar(mensagemDe(err), "erro");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Titulo titulo="Mensagens & Chat" texto="Atendimento no WhatsApp pelo painel. As mensagens recebidas chegam pela Evolution." />
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <aside className="max-h-[70vh] overflow-y-auto rounded-3xl bg-white p-2 ring-1 ring-mata/10">
          {conversas === null && <p className="p-4 text-sm text-tinta/60">Carregando…</p>}
          {conversas?.length === 0 && <p className="p-4 text-sm text-tinta/60">Nenhuma conversa ainda. Elas aparecem quando um cliente escreve no WhatsApp.</p>}
          {conversas?.map((c) => (
            <button key={c.clienteId} type="button" onClick={() => abrir(c)}
              className={`flex w-full items-start gap-2 rounded-2xl px-3 py-2.5 text-left transition ${atual?.clienteId === c.clienteId ? "bg-palha" : "hover:bg-palha/60"}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{c.nome}</p>
                <p className="truncate text-sm text-tinta/60">{c.ultimoTexto}</p>
              </div>
              {c.naoLidas > 0 && <span className="mt-0.5 rounded-full bg-folha px-2 py-0.5 text-xs font-bold text-white">{c.naoLidas}</span>}
            </button>
          ))}
        </aside>

        <section className="flex max-h-[70vh] flex-col rounded-3xl bg-white ring-1 ring-mata/10">
          {!atual ? (
            <p className="grid flex-1 place-items-center p-8 text-sm text-tinta/60">Selecione uma conversa para responder.</p>
          ) : (
            <>
              <header className="border-b border-mata/10 px-5 py-3">
                <p className="font-extrabold">{atual.nome}</p>
                <p className="text-xs text-tinta/60">{telefone(atual.whatsapp)}</p>
              </header>
              <div className="flex-1 space-y-2 overflow-y-auto p-5">
                {historico.map((m, i) => (
                  <div key={i} className={`flex ${m.entrada ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.entrada ? "bg-palha" : "bg-folha text-white"}`}>
                      <p className="whitespace-pre-wrap break-words">{m.texto}</p>
                      <p className={`mt-1 text-[11px] ${m.entrada ? "text-tinta/50" : "text-white/70"}`}>{dataHoraBr(m.em)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={responder} className="flex items-end gap-2 border-t border-mata/10 p-3">
                <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} placeholder="Escreva uma mensagem…"
                  className="campo flex-1 resize-none" />
                <button type="submit" disabled={enviando || !texto.trim()} className="btn-escuro !px-5 !py-2.5">{enviando ? "…" : "Enviar"}</button>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}
