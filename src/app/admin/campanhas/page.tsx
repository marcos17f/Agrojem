"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { dataHoraBr, ehGestor } from "../_lib/crm";

type Status = "RASCUNHO" | "ENVIANDO" | "CONCLUIDA";
type Campanha = { id: number; titulo: string; status: Status; total: number; enviados: number; criadaEm: string };

const SELO: Record<Status, { texto: string; cor: string }> = {
  RASCUNHO: { texto: "Rascunho", cor: "bg-palha text-tinta/70" },
  ENVIANDO: { texto: "Enviando", cor: "bg-amber-100 text-amber-700" },
  CONCLUIDA: { texto: "Concluída", cor: "bg-green-100 text-green-700" },
};

/** Campanhas de WhatsApp: escreve, dispara e acompanha. Só clientes que aceitaram promoções (LGPD). */
export default function Campanhas() {
  const { sessao, avisar, confirmar } = usePainel();
  const [total, setTotal] = useState<number | null>(null);
  const [lista, setLista] = useState<Campanha[]>([]);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(() => {
    api<{ total: number }>("/admin/crm/campanhas/destinatarios").then((d) => setTotal(d.total)).catch((e) => avisar(mensagemDe(e), "erro"));
    api<Campanha[]>("/admin/crm/campanhas").then(setLista).catch(() => {});
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);

  // Atualiza a barra de progresso ao vivo só enquanto houver campanha em envio e a aba estiver visível.
  const temEmAndamento = lista.some((c) => c.status === "ENVIANDO");
  useEffect(() => {
    if (!temEmAndamento) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        api<Campanha[]>("/admin/crm/campanhas").then(setLista).catch(() => {});
      }
    }, 10_000);
    return () => window.clearInterval(t);
  }, [temEmAndamento]);

  if (sessao && !ehGestor(sessao.perfil)) return <p className="text-tinta/60">Só administradores e gerentes enviam campanhas.</p>;

  async function disparar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    if (!(await confirmar(`Enviar "${titulo}" para ${total ?? 0} clientes? O envio é espaçado (anti-ban) e não dá para desfazer.`, "Enviar campanha"))) return;
    setEnviando(true);
    try {
      await api("/admin/crm/campanhas", { metodo: "POST", corpo: { titulo, texto } });
      avisar("Campanha criada. O envio começou e segue aos poucos.");
      setTitulo(""); setTexto("");
      carregar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Titulo titulo="Campanhas & Promo" texto="Disparo de promoção no WhatsApp, só para quem aceitou receber. Enviado aos poucos para proteger o número." />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={disparar} className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="rounded-xl bg-palha/60 px-4 py-3 text-sm text-tinta/75">
            <b>{total ?? "…"}</b> cliente(s) vão receber. Cada mensagem leva a instrução de saída (LGPD) e sai com intervalo de 15–35s.
          </p>
          <Campo rotulo="Título (só para você)" erro={erros.titulo}>
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} className="campo" placeholder="Ex.: Promoção de irrigação — novembro" />
          </Campo>
          <Campo rotulo="Mensagem" erro={erros.texto} ajuda="Use {nome} para o primeiro nome do cliente.">
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} className="campo resize-none"
              placeholder="Oi {nome}! Esta semana os kits de irrigação estão com condição especial. Quer que eu te mande os detalhes?" />
          </Campo>
          <button type="submit" disabled={enviando || !total} className="btn-escuro w-full">{enviando ? "Disparando…" : "Enviar campanha"}</button>
        </form>

        <section className="space-y-3">
          <p className="rotulo text-folha">Campanhas enviadas</p>
          {lista.length === 0 && <p className="rounded-3xl bg-white p-6 text-sm text-tinta/60 ring-1 ring-mata/10">Nenhuma campanha ainda.</p>}
          {lista.map((c) => (
            <article key={c.id} className="rounded-3xl bg-white p-5 ring-1 ring-mata/10">
              <div className="flex items-start justify-between gap-3">
                <p className="font-bold">{c.titulo}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${SELO[c.status].cor}`}>{SELO[c.status].texto}</span>
              </div>
              <p className="mt-1 text-sm text-tinta/60">{dataHoraBr(c.criadaEm)}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-palha">
                <div className="h-full bg-folha" style={{ width: `${c.total ? Math.round((c.enviados / c.total) * 100) : 0}%` }} />
              </div>
              <p className="mt-1 text-xs text-tinta/60">{c.enviados} de {c.total} enviadas</p>
            </article>
          ))}
        </section>
      </div>
    </>
  );
}
