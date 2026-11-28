"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import { dataHoraBr, telefone } from "../_lib/crm";

type Conversa = { clienteId: number; nome: string; whatsapp: string; ultimoTexto: string; ultimoEm: string; naoLidas: number };
type Mensagem = { entrada: boolean; texto: string; em: string };

/** Fotos já pedidas nesta sessão do painel (limitado a 200 entradas; falhas transitórias e URLs expiradas saem do cache). */
const MAX_CACHE_FOTOS = 200;
const fotos = new Map<number, Promise<string | null>>();
function fotoDe(clienteId: number): Promise<string | null> {
  let p = fotos.get(clienteId);
  if (!p) {
    if (fotos.size >= MAX_CACHE_FOTOS) {
      const primeiro = fotos.keys().next().value;
      if (primeiro !== undefined) fotos.delete(primeiro);
    }
    p = api<{ url: string | null }>(`/admin/crm/conversas/${clienteId}/foto`)
      .then((r) => r.url)
      .catch(() => {
        fotos.delete(clienteId);
        return null;
      });
    fotos.set(clienteId, p);
  }
  return p;
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter((p) => /\p{L}/u.test(p));
  const primeira = partes[0]?.[0] ?? "";
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? "") : "";
  return (primeira + ultima).toUpperCase() || "?";
}

/** Foto do perfil do WhatsApp; sem foto (ou se a URL temporária expirou) mostra as iniciais. */
function Avatar({ clienteId, nome, tamanho = "h-10 w-10" }: { clienteId: number; nome: string; tamanho?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let vivo = true;
    setUrl(null);
    setFalhou(false);
    fotoDe(clienteId).then((u) => { if (vivo) setUrl(u); });
    return () => { vivo = false; };
  }, [clienteId]);

  return (
    <span className={`${tamanho} grid shrink-0 place-items-center overflow-hidden rounded-full bg-mata/10 text-sm font-bold text-mata`}>
      {url && !falhou ? (
        // <img> e não next/image: a URL é do WhatsApp, temporária, e não vale passar pelo otimizador da Vercel
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-full w-full object-cover" onError={() => { fotos.delete(clienteId); setFalhou(true); }} />
      ) : (
        <span aria-hidden="true">{iniciais(nome)}</span>
      )}
    </span>
  );
}

/** Caixa de WhatsApp: conversas à esquerda, histórico e resposta à direita. Recebe pelo webhook, responde pela Evolution. */
export default function Mensagens() {
  const { avisar } = usePainel();
  const [conversas, setConversas] = useState<Conversa[] | null>(null);
  const [atual, setAtual] = useState<Conversa | null>(null);
  const [historico, setHistorico] = useState<Mensagem[]>([]);
  const [busca, setBusca] = useState("");
  const [soNaoLidas, setSoNaoLidas] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fimChat = useRef<HTMLDivElement>(null);
  const ctrlConversa = useRef<AbortController | null>(null);
  const atualIdRef = useRef<number | null>(null);

  const carregar = useCallback(() => {
    api<Conversa[]>("/admin/crm/conversas")
      .then((lista) => {
        if (lista.length === 0) fotos.clear();
        setConversas(lista);
      })
      .catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => () => ctrlConversa.current?.abort(), []);

  // Atualização automática leve (10s) só com a aba visível, cancelando requisições antigas ao trocar de conversa.
  useEffect(() => {
    const alvoId = atual?.clienteId ?? null;
    atualIdRef.current = alvoId;
    let ctrlPoll: AbortController | null = null;
    const t = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      ctrlPoll?.abort();
      ctrlPoll = new AbortController();
      const { signal } = ctrlPoll;
      api<Conversa[]>("/admin/crm/conversas", { signal }).then(setConversas).catch(() => {});
      if (alvoId !== null) {
        api<Mensagem[]>(`/admin/crm/conversas/${alvoId}`, { signal })
          .then((msgs) => {
            if (!signal.aborted && atualIdRef.current === alvoId) setHistorico(msgs);
          })
          .catch(() => {});
      }
    }, 10_000);
    return () => {
      window.clearInterval(t);
      ctrlPoll?.abort();
    };
  }, [atual?.clienteId]);

  // Mantém a rolagem no fim da conversa quando chegam mensagens novas.
  useEffect(() => {
    fimChat.current?.scrollIntoView({ behavior: "smooth" });
  }, [historico.length, atual?.clienteId]);

  async function abrir(c: Conversa) {
    ctrlConversa.current?.abort();
    const ctrl = new AbortController();
    ctrlConversa.current = ctrl;
    atualIdRef.current = c.clienteId;
    setAtual(c);
    setHistorico([]);
    try {
      const msgs = await api<Mensagem[]>(`/admin/crm/conversas/${c.clienteId}`, { signal: ctrl.signal });
      if (ctrl.signal.aborted || atualIdRef.current !== c.clienteId) return;
      setHistorico(msgs);
      if (c.naoLidas > 0) carregar(); // some o badge de não lidas
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      avisar(mensagemDe(e), "erro");
    }
  }

  async function enviarMensagem() {
    if (!atual || !texto.trim() || enviando) return;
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

  function responder(e: FormEvent) {
    e.preventDefault();
    void enviarMensagem();
  }

  function aoTeclar(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void enviarMensagem();
    }
  }

  const filtradas = useMemo(() => {
    if (!conversas) return null;
    const termo = busca.trim().toLowerCase();
    const digitos = busca.replace(/\D/g, "");
    return conversas.filter((c) => {
      if (soNaoLidas && c.naoLidas <= 0) return false;
      if (!termo) return true;
      return c.nome.toLowerCase().includes(termo) || (digitos.length >= 3 && c.whatsapp.includes(digitos));
    });
  }, [conversas, busca, soNaoLidas]);

  return (
    <>
      <Titulo titulo="Mensagens & Chat" texto="Atendimento no WhatsApp pelo painel. As mensagens recebidas chegam pela Evolution." />
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <aside className="flex max-h-[70vh] flex-col rounded-3xl bg-white p-2 ring-1 ring-mata/10">
          <div className="mb-2 flex items-center gap-1.5 px-1 pt-1">
            <input type="search" aria-label="Buscar conversa" value={busca} onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar nome ou WhatsApp…" className="campo !py-1.5 text-sm" />
            <button type="button" aria-pressed={soNaoLidas} onClick={() => setSoNaoLidas((v) => !v)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${soNaoLidas ? "bg-folha text-white" : "bg-palha text-tinta/75 hover:bg-areia"}`}>
              Não lidas
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filtradas === null && <p className="p-4 text-sm text-tinta/60">Carregando…</p>}
            {filtradas?.length === 0 && (
              <p className="p-4 text-sm text-tinta/60">
                {conversas?.length ? "Nenhuma conversa com esse filtro." : "Nenhuma conversa ainda. Elas aparecem quando um cliente escreve no WhatsApp."}
              </p>
            )}
            {filtradas?.map((c) => (
              <button key={c.clienteId} type="button" onClick={() => abrir(c)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${atual?.clienteId === c.clienteId ? "bg-palha" : "hover:bg-palha/60"}`}>
                <Avatar clienteId={c.clienteId} nome={c.nome} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{c.nome}</p>
                  <p className="truncate text-sm text-tinta/60">{c.ultimoTexto}</p>
                </div>
                {c.naoLidas > 0 && <span className="mt-0.5 rounded-full bg-folha px-2 py-0.5 text-xs font-bold text-white">{c.naoLidas}</span>}
              </button>
            ))}
          </div>
        </aside>

        <section className="flex max-h-[70vh] flex-col rounded-3xl bg-white ring-1 ring-mata/10">
          {!atual ? (
            <p className="grid flex-1 place-items-center p-8 text-sm text-tinta/60">Selecione uma conversa para responder.</p>
          ) : (
            <>
              <header className="flex flex-wrap items-center gap-3 border-b border-mata/10 px-5 py-3">
                <Avatar clienteId={atual.clienteId} nome={atual.nome} tamanho="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold">{atual.nome}</p>
                  <p className="text-xs text-tinta/60">{telefone(atual.whatsapp)}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/admin/clientes/${atual.clienteId}/`} className="rounded-full bg-palha px-3 py-1.5 text-xs font-bold text-tinta hover:bg-areia">Ficha</Link>
                  <Link href={`/admin/funil/novo/?cliente=${atual.clienteId}`} className="rounded-full bg-mata px-3 py-1.5 text-xs font-bold text-white hover:bg-folha">+ Orçamento</Link>
                </div>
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
                <div ref={fimChat} />
              </div>
              <form onSubmit={responder} className="flex items-end gap-2 border-t border-mata/10 p-3">
                <textarea value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={aoTeclar} rows={2}
                  placeholder="Escreva uma mensagem… (Enter envia, Shift+Enter quebra linha)"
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
