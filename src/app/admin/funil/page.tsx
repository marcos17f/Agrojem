"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Icone } from "@/components/Icone";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { Modal } from "../_componentes/Modal";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaGanho, esquemaPerdido, esquemaProposta, esquemaReabrir } from "../_lib/esquemas";
import {
  ALERTAS, FORMAS_PAGAMENTO, FRENTES, ICONE_FRENTE, LISTA_FRENTES, LISTA_STATUS, MOTIVOS_PERDA, ORIGENS, STATUS,
  dataBr, dataHoraBr, diaLoja, ehGestor, haQuanto, lerReais, reais, reaisCurto, telefone,
  type Card, type Detalhe, type Evento, type Quadro, type Status, type Vendedor,
} from "../_lib/crm";
import type { Sessao } from "../_lib/tipos";

/** Cor de cada coluna (faixa do topo e contador). */
const COR: Record<Status, string> = {
  NOVO: "bg-agua",
  EM_ATENDIMENTO: "bg-folha",
  PROPOSTA_ENVIADA: "bg-anil",
  NEGOCIACAO: "bg-amber-500",
  GANHO: "bg-broto",
  PERDIDO: "bg-tinta/40",
};
const COR_ALERTA = { ESFRIANDO: "bg-amber-100 text-amber-900", SEM_RESPOSTA: "bg-orange-100 text-orange-900", PROPOSTA_VENCIDA: "bg-red-100 text-red-800" } as const;

type Acao = "proposta" | "valor" | "ganho" | "perdido" | "reabrir" | "responsavel";
const RECOLHIDAS = "agrojem_funil_recolhidas";
const ATUALIZAR_A_CADA = 30_000;

export default function FunilAdmin() {
  return (
    <Suspense fallback={<p className="text-tinta/60">Carregando…</p>}>
      <Funil />
    </Suspense>
  );
}

function Funil() {
  const { sessao, avisar, confirmar } = usePainel();
  const params = useSearchParams();
  const [quadro, setQuadro] = useState<Quadro | null>(null);
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [filtros, setFiltros] = useState({ frente: "", vendedor: "", origem: "", meuFoco: false });
  const [busca, setBusca] = useState("");
  const [soAlertas, setSoAlertas] = useState(false);
  const [recolhidas, setRecolhidas] = useState<Status[]>([]);
  const [acao, setAcao] = useState<{ tipo: Acao; card: Card } | null>(null);
  const [detalhe, setDetalhe] = useState<Detalhe | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [atualizadoEm, setAtualizadoEm] = useState(Date.now());
  const ocupado = useRef(false); // modal aberto: a atualização automática espera
  const ctrlQuadro = useRef<AbortController | null>(null);

  const carregar = useCallback(() => {
    ctrlQuadro.current?.abort();
    const ctrl = new AbortController();
    ctrlQuadro.current = ctrl;
    const q = new URLSearchParams();
    if (filtros.frente) q.set("frente", filtros.frente);
    if (filtros.vendedor) q.set("vendedor", filtros.vendedor);
    if (filtros.origem) q.set("origem", filtros.origem);
    if (filtros.meuFoco) q.set("meuFoco", "true");
    setErroCarga(null);
    return api<Quadro>(`/admin/crm/orcamentos?${q}`, { signal: ctrl.signal })
      .then((d) => {
        if (ctrl.signal.aborted) return;
        setQuadro(d);
        setAtualizadoEm(Date.now());
      })
      .catch((e) => {
        if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [filtros, avisar]);

  useEffect(() => {
    carregar();
    return () => ctrlQuadro.current?.abort();
  }, [carregar]);
  useEffect(() => {
    api<Vendedor[]>("/admin/crm/vendedores").then(setVendedores).catch(() => {});
    try {
      const salvo: unknown = JSON.parse(localStorage.getItem(RECOLHIDAS) ?? "[]");
      if (Array.isArray(salvo)) {
        setRecolhidas(salvo.filter((x): x is Status => typeof x === "string" && x in STATUS));
      }
    } catch { /* sem storage */ }
  }, []);
  // ao vivo: outro vendedor assumiu, chegou pedido do site... (pausa com janela aberta ou aba escondida)
  useEffect(() => {
    const t = setInterval(() => { if (!ocupado.current && document.visibilityState === "visible") carregar(); }, ATUALIZAR_A_CADA);
    return () => clearInterval(t);
  }, [carregar]);
  useEffect(() => { ocupado.current = acao !== null; }, [acao]);

  const abrirDetalhe = useCallback((id: number) => {
    api<Detalhe>(`/admin/crm/orcamentos/${id}`).then(setDetalhe).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);
  useEffect(() => {
    const id = Number(params.get("abrir"));
    if (id) abrirDetalhe(id);
  }, [params, abrirDetalhe]);

  function alternarColuna(s: Status) {
    setRecolhidas((r) => {
      const novo = r.includes(s) ? r.filter((x) => x !== s) : [...r, s];
      try { localStorage.setItem(RECOLHIDAS, JSON.stringify(novo)); } catch { /* sem storage */ }
      return novo;
    });
  }

  /** Executa uma ação do card; devolve true se deu certo (a janela fecha). */
  async function executar(card: Card, caminho: string, corpo: object = {}, sucesso = "Pronto."): Promise<boolean> {
    try {
      const d = await api<Detalhe>(`/admin/crm/orcamentos/${card.id}/${caminho}`, { metodo: "POST", corpo: { ...corpo, versao: card.versao } });
      avisar(sucesso);
      if (detalhe?.card.id === card.id) setDetalhe(d);
      carregar();
      return true;
    } catch (e) {
      avisar(mensagemDe(e), "erro");
      if (e instanceof ErroApi && e.status === 409) carregar(); // alguém mexeu antes: mostra o estado atual
      if (e instanceof ErroApi && Object.keys(e.campos).length > 0) throw e;
      return false;
    }
  }

  async function voltar(card: Card) {
    const destino = card.status === "EM_ATENDIMENTO" ? "a fila (sem responsável)" : `"${STATUS[LISTA_STATUS[LISTA_STATUS.indexOf(card.status) - 1]!]}"`;
    if (await confirmar(`Voltar o orçamento de ${card.cliente.nome} para ${destino}?`, "Voltar")) {
      await executar(card, "voltar", {}, "Orçamento voltou uma etapa.");
    }
  }

  const porStatus = useMemo(() => {
    const m = new Map<Status, Card[]>(LISTA_STATUS.map((s) => [s, []]));
    const termo = busca.trim().toLowerCase();
    quadro?.cards.forEach((c) => {
      if (soAlertas && c.alertas.length === 0) return;
      if (termo) {
        const alvo = `${c.cliente.nome} ${c.cliente.cidade} ${c.cliente.whatsapp} ${c.itens.map((i) => i.produtoNome).join(" ")}`.toLowerCase();
        if (!alvo.includes(termo)) return;
      }
      m.get(c.status)!.push(c);
    });
    return m;
  }, [quadro, busca, soAlertas]);

  const fecharGaveta = useCallback(() => setDetalhe(null), []);
  const admin = ehGestor(sessao?.perfil);
  const n = quadro?.numeros;

  return (
    <>
      <Titulo titulo="Funil de vendas" texto="Do pedido ao fechamento. Os botões de cada card seguem as regras do funil; quem decide é o servidor.">
        <Link href="/admin/funil/novo/" className="btn-escuro">+ Novo orçamento</Link>
      </Titulo>

      <section aria-label="Números do funil" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <Numero rotulo="Novos hoje" valor={n ? String(n.novosHoje) : "…"} />
        <Numero rotulo="Em aberto" valor={n ? String(n.emAberto) : "…"} />
        <Numero rotulo="Em negociação" valor={n ? reaisCurto(n.valorEmNegociacao) : "…"} ajuda="soma das propostas abertas" />
        <Numero rotulo="Ganhos no mês" valor={n ? reaisCurto(n.valorGanhoMes) : "…"} ajuda={n ? `${n.ganhosMes} venda${n.ganhosMes === 1 ? "" : "s"}` : undefined} destaque />
        <Numero rotulo="Conversão do mês" valor={n ? (n.conversaoMes == null ? "—" : `${n.conversaoMes}%`) : "…"} ajuda="ganhos ÷ fechados no mês" />
      </section>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input type="search" aria-label="Buscar no funil" value={busca} onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar produtor, cidade ou produto…" className="campo !w-56 !py-2 text-sm" />
        <select aria-label="Filtrar por frente" value={filtros.frente} onChange={(e) => setFiltros((f) => ({ ...f, frente: e.target.value }))} className="campo !w-auto !py-2 text-sm">
          <option value="">Todas as frentes</option>
          {LISTA_FRENTES.map((f) => <option key={f} value={f}>{FRENTES[f]}</option>)}
        </select>
        <select aria-label="Filtrar por vendedor" value={filtros.vendedor} onChange={(e) => setFiltros((f) => ({ ...f, vendedor: e.target.value }))} className="campo !w-auto !py-2 text-sm">
          <option value="">Todos os vendedores</option>
          <option value="0">Só a fila (sem dono)</option>
          {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
        </select>
        <select aria-label="Filtrar por origem" value={filtros.origem} onChange={(e) => setFiltros((f) => ({ ...f, origem: e.target.value }))} className="campo !w-auto !py-2 text-sm">
          <option value="">Todas as origens</option>
          {Object.entries(ORIGENS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" aria-pressed={filtros.meuFoco} onClick={() => setFiltros((f) => ({ ...f, meuFoco: !f.meuFoco }))}
          className={`btn !px-4 !py-2 text-sm ${filtros.meuFoco ? "bg-mata text-white" : "bg-white text-tinta ring-1 ring-mata/15 hover:bg-palha"}`}>
          <Icone nome="check" className="size-4" /> Meu foco
        </button>
        <button type="button" aria-pressed={soAlertas} onClick={() => setSoAlertas((v) => !v)}
          className={`btn !px-4 !py-2 text-sm ${soAlertas ? "bg-amber-600 text-white" : "bg-white text-tinta ring-1 ring-mata/15 hover:bg-palha"}`}>
          Só alertas
        </button>
        <span className="ml-auto flex items-center gap-2 text-xs text-tinta/55">
          Atualizado {haQuanto(new Date(atualizadoEm).toISOString())}
          <button type="button" onClick={() => carregar()} className="rounded-full px-2 py-1 font-bold text-folha hover:bg-palha">Atualizar</button>
        </span>
      </div>

      {!quadro ? (
        erroCarga ? (
          <div role="alert" className="max-w-md space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="font-bold text-red-700">{erroCarga}</p>
            <button type="button" onClick={() => carregar()} className="btn-escuro text-sm">Tentar novamente</button>
          </div>
        ) : (
          <p className="text-tinta/60">Carregando…</p>
        )
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
          <div className="flex snap-x gap-3">
            {LISTA_STATUS.map((s) => {
              const cards = porStatus.get(s)!;
              const total = cards.reduce((t, c) => t + ((s === "GANHO" ? c.valorFinal : c.valorProposta) ?? 0), 0);
              const recolhida = recolhidas.includes(s);
              return (
                <section key={s} aria-label={STATUS[s]} className={`snap-start rounded-3xl bg-palha/60 ${recolhida ? "w-14 shrink-0" : "w-[min(82vw,18rem)] shrink-0 xl:w-auto xl:min-w-[15rem] xl:flex-1"}`}>
                  <div className={`h-1.5 rounded-t-3xl ${COR[s]}`} />
                  <header className={`flex items-center gap-2 p-3 ${recolhida ? "flex-col" : ""}`}>
                    <button type="button" onClick={() => alternarColuna(s)} aria-expanded={!recolhida} title={recolhida ? `Abrir ${STATUS[s]}` : `Recolher ${STATUS[s]}`}
                      className="grid size-7 shrink-0 place-items-center rounded-full text-tinta/60 hover:bg-white">
                      <Icone nome="seta" className={`size-4 transition ${recolhida ? "" : "rotate-90"}`} />
                    </button>
                    <h2 className={`text-sm font-extrabold ${recolhida ? "[writing-mode:vertical-rl]" : "flex-1"}`}>{STATUS[s]}</h2>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold">{cards.length}</span>
                  </header>
                  {!recolhida && (
                    <div className="space-y-2.5 px-2.5 pb-3">
                      {total > 0 && <p className="px-1 text-xs font-semibold text-tinta/60">{reais(total)}{s === "GANHO" || s === "PERDIDO" ? " · este mês" : ""}</p>}
                      {cards.length === 0 && <p className="rounded-2xl border border-dashed border-mata/15 p-4 text-center text-xs text-tinta/50">Nada aqui.</p>}
                      {cards.map((c) => (
                        <CardOrcamento key={c.id} card={c} sessao={sessao} vendedores={vendedores}
                          abrir={() => abrirDetalhe(c.id)}
                          assumir={() => executar(c, "assumir", {}, `Você assumiu o orçamento de ${c.cliente.nome}.`)}
                          negociar={() => executar(c, "negociacao", {}, "Orçamento em negociação.")}
                          voltar={() => voltar(c)}
                          acao={(tipo) => setAcao({ tipo, card: c })} />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {acao && (
        <JanelaAcao acao={acao} validadePadraoDias={quadro?.validadePadraoDias ?? 7}
          vendedores={vendedores.filter((v) => ehGestor(v.perfil) || v.frentes.includes(acao.card.frente))}
          fechar={() => setAcao(null)} executar={executar} />
      )}

      {detalhe && (
        <Gaveta detalhe={detalhe} admin={admin} fechar={fecharGaveta}
          enviarZap={() => executar(detalhe.card, "whatsapp", {}, `Proposta enviada no WhatsApp de ${detalhe.card.cliente.nome}.`)} />
      )}
    </>
  );
}

function Numero({ rotulo, valor, ajuda, destaque }: { rotulo: string; valor: string; ajuda?: string; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ring-1 ${destaque ? "bg-mata text-white ring-mata" : "bg-white ring-mata/10"}`}>
      <p className={`text-xs font-bold uppercase tracking-wider ${destaque ? "text-broto" : "text-tinta/55"}`}>{rotulo}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{valor}</p>
      {ajuda && <p className={`text-xs ${destaque ? "text-white/70" : "text-tinta/50"}`}>{ajuda}</p>}
    </div>
  );
}

function CardOrcamento({ card: c, sessao, vendedores, abrir, assumir, negociar, voltar, acao }: {
  card: Card;
  sessao: Sessao | null;
  vendedores: Vendedor[];
  abrir: () => void;
  assumir: () => void;
  negociar: () => void;
  voltar: () => void;
  acao: (tipo: Acao) => void;
}) {
  const admin = ehGestor(sessao?.perfil);
  const podeAssumir = c.status === "NOVO" && (admin || !!sessao?.frentes.includes(c.frente));
  const valor = c.status === "GANHO" ? c.valorFinal : c.valorProposta;
  const itens = c.itens.slice(0, 2).map((i) => `${i.quantidade}x ${i.produtoNome}`).join(" · ") + (c.itens.length > 2 ? ` +${c.itens.length - 2}` : "");
  const eu = c.vendedor?.id === sessao?.id;
  const temOutroVendedor = vendedores.length > 1;

  const botoes: { rotulo: string; fazer: () => void; principal?: boolean }[] = [];
  if (podeAssumir) botoes.push({ rotulo: "Assumir", fazer: assumir, principal: true });
  if (c.podeOperar) {
    if (c.status === "EM_ATENDIMENTO") botoes.push({ rotulo: "Enviar proposta", fazer: () => acao("proposta"), principal: true });
    if (c.status === "PROPOSTA_ENVIADA") botoes.push({ rotulo: "Fechar venda", fazer: () => acao("ganho"), principal: true }, { rotulo: "Em negociação", fazer: negociar });
    if (c.status === "NEGOCIACAO") botoes.push({ rotulo: "Fechar venda", fazer: () => acao("ganho"), principal: true });
    if (c.status === "PROPOSTA_ENVIADA" || c.status === "NEGOCIACAO") botoes.push({ rotulo: "Ajustar valor", fazer: () => acao("valor") });
    if (c.status !== "GANHO" && c.status !== "PERDIDO") botoes.push({ rotulo: "Perdido", fazer: () => acao("perdido") });
    if (c.status !== "NOVO" && c.status !== "GANHO" && c.status !== "PERDIDO") botoes.push({ rotulo: "Voltar", fazer: voltar });
  }
  if (admin && (c.status === "GANHO" || c.status === "PERDIDO")) botoes.push({ rotulo: "Reabrir", fazer: () => acao("reabrir") });
  if (admin && c.status !== "GANHO" && c.status !== "PERDIDO" && temOutroVendedor) botoes.push({ rotulo: c.vendedor ? "Redistribuir" : "Atribuir", fazer: () => acao("responsavel") });

  const principal = botoes.find((b) => b.principal);
  const outros = botoes.filter((b) => b !== principal);

  return (
    <article className={`rounded-2xl bg-white p-3 shadow-sm ring-1 ${eu ? "ring-folha/40" : "ring-mata/10"}`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold text-tinta/55">
        <span className="inline-flex items-center gap-1 rounded-full bg-areia px-2 py-0.5 text-tinta/75" title={FRENTES[c.frente]}>
          <Icone nome={ICONE_FRENTE[c.frente]} className="size-3.5" /> {FRENTES[c.frente].split(" ")[0]}
        </span>
        <span>{ORIGENS[c.origem]}{c.pedido ? ` · nº ${c.pedido}` : ""}</span>
        <span className="ml-auto" title={dataHoraBr(c.statusDesde)}>{haQuanto(c.statusDesde)}</span>
      </div>
      <button type="button" onClick={abrir} className="mt-1.5 block w-full text-left">
        <span className="block font-extrabold leading-tight hover:text-folha">{c.cliente.nome}</span>
        <span className="block text-xs text-tinta/60">{c.cliente.cidade}{c.cliente.uf ? ` – ${c.cliente.uf}` : ""}</span>
        <span className="mt-1 block truncate text-xs text-tinta/75" title={c.itens.map((i) => `${i.quantidade}x ${i.produtoNome}`).join("\n")}>{itens}</span>
      </button>
      {(valor != null || c.motivoPerda) && (
        <p className="mt-1.5 text-sm font-extrabold tabular-nums">
          {c.motivoPerda ? <span className="text-tinta/60">Motivo: {MOTIVOS_PERDA[c.motivoPerda]}</span> : reais(valor)}
          {c.status === "GANHO" && c.formaPagamento && <span className="ml-1 text-xs font-semibold text-tinta/55">· {FORMAS_PAGAMENTO[c.formaPagamento].split(" ")[0]}</span>}
          {(c.status === "PROPOSTA_ENVIADA" || c.status === "NEGOCIACAO") && c.validadeProposta && <span className="ml-1 text-xs font-semibold text-tinta/55">· até {dataBr(c.validadeProposta)}</span>}
        </p>
      )}
      {c.alertas.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {c.alertas.map((a) => <span key={a} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COR_ALERTA[a]}`}>{ALERTAS[a]}</span>)}
        </div>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-tinta/60">
        <span className={`size-2 rounded-full ${c.vendedor ? "bg-folha" : "bg-agua"}`} />
        {c.vendedor ? (eu ? "Você" : c.vendedor.nome) : "Fila aberta"}
      </p>
      {botoes.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {principal && <button type="button" onClick={principal.fazer} className="btn-escuro w-full !py-2 text-xs">{principal.rotulo}</button>}
          {outros.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {outros.map((b) => (
                <button key={b.rotulo} type="button" onClick={b.fazer} className="rounded-full bg-areia px-2.5 py-1 text-[11px] font-bold text-tinta/75 hover:bg-palha">{b.rotulo}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** Janelas das ações que pedem dados: proposta, ajuste de valor, fechar venda, perdido, reabrir e responsável. */
function JanelaAcao({ acao: { tipo, card }, validadePadraoDias, vendedores, fechar, executar }: {
  acao: { tipo: Acao; card: Card };
  validadePadraoDias: number;
  vendedores: Vendedor[];
  fechar: () => void;
  executar: (card: Card, caminho: string, corpo?: object, sucesso?: string) => Promise<boolean>;
}) {
  const [f, setF] = useState(() => ({
    valor: card.valorProposta ? card.valorProposta.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "",
    validade: card.validadeProposta ?? diaLoja(validadePadraoDias),
    formaPagamento: "",
    entregaPrevista: "",
    motivo: "",
    texto: "",
    justificativa: "",
    vendedorId: card.vendedor ? String(card.vendedor.id) : "",
  }));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const mudar = (campo: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [campo]: e.target.value }));

  const config = {
    proposta: { titulo: `Enviar proposta · ${card.cliente.nome}`, botao: "Registrar proposta" },
    valor: { titulo: `Ajustar valor · ${card.cliente.nome}`, botao: "Salvar valor" },
    ganho: { titulo: `Fechar venda · ${card.cliente.nome}`, botao: "Fechar venda" },
    perdido: { titulo: `Marcar como perdido · ${card.cliente.nome}`, botao: "Marcar perdido" },
    reabrir: { titulo: `Reabrir · ${card.cliente.nome}`, botao: "Reabrir" },
    responsavel: { titulo: `Responsável · ${card.cliente.nome}`, botao: "Atribuir" },
  }[tipo];

  async function enviar(e: FormEvent) {
    e.preventDefault();
    let caminho: string = tipo;
    let corpo: object;
    let sucesso: string;
    const validar = <T,>(r: { success: true; data: T } | { success: false; error: Parameters<typeof errosDe>[0] }): T | null => {
      if (r.success) return r.data;
      setErros(errosDe(r.error));
      return null;
    };
    if (tipo === "proposta" || tipo === "valor") {
      const d = validar(esquemaProposta.safeParse({ valor: lerReais(f.valor), validade: f.validade }));
      if (!d) return;
      corpo = d;
      sucesso = tipo === "proposta" ? "Proposta registrada." : "Valor atualizado. O anterior fica no histórico.";
    } else if (tipo === "ganho") {
      const d = validar(esquemaGanho.safeParse({ valorFinal: lerReais(f.valor), formaPagamento: f.formaPagamento || undefined, entregaPrevista: f.entregaPrevista }));
      if (!d) return;
      corpo = d;
      sucesso = "Venda fechada!";
    } else if (tipo === "perdido") {
      const d = validar(esquemaPerdido.safeParse({ motivo: f.motivo || undefined, texto: f.texto }));
      if (!d) return;
      corpo = d;
      sucesso = "Orçamento marcado como perdido.";
    } else if (tipo === "reabrir") {
      const d = validar(esquemaReabrir.safeParse({ justificativa: f.justificativa }));
      if (!d) return;
      corpo = d;
      sucesso = "Orçamento reaberto.";
    } else {
      if (!f.vendedorId) return setErros({ vendedorId: "escolha o vendedor" });
      caminho = "responsavel";
      corpo = { vendedorId: Number(f.vendedorId) };
      sucesso = "Responsável atualizado.";
    }
    setOcupado(true);
    try {
      if (await executar(card, caminho, corpo, sucesso)) fechar();
    } catch (err) {
      if (err instanceof ErroApi) setErros(Object.fromEntries(Object.entries(err.campos).map(([k, v]) => [k === "valor" || k === "valorFinal" ? "valor" : k, v])));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Modal titulo={config.titulo} aberto aoFechar={fechar} aoEnviar={enviar} botao={config.botao} ocupado={ocupado} perigo={tipo === "perdido"}>
      {(tipo === "proposta" || tipo === "valor" || tipo === "ganho") && (
        <Campo rotulo={tipo === "ganho" ? "Valor final (R$)" : "Valor total da proposta (R$)"} erro={erros.valor ?? erros.valorFinal}>
          <input value={f.valor} onChange={mudar("valor")} inputMode="decimal" placeholder="185.000,00" className="campo tabular-nums" autoFocus />
        </Campo>
      )}
      {(tipo === "proposta" || tipo === "valor") && (
        <Campo rotulo="Válida até" erro={erros.validade} ajuda={`Padrão: ${validadePadraoDias} dias.`}>
          <input type="date" value={f.validade} min={diaLoja()} onChange={mudar("validade")} className="campo" />
        </Campo>
      )}
      {tipo === "ganho" && (
        <>
          <Campo rotulo="Forma de pagamento" erro={erros.formaPagamento}>
            <select value={f.formaPagamento} onChange={mudar("formaPagamento")} className="campo">
              <option value="" disabled>Escolha…</option>
              {Object.entries(FORMAS_PAGAMENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Entrega prevista" erro={erros.entregaPrevista}>
            <input type="date" value={f.entregaPrevista} onChange={mudar("entregaPrevista")} className="campo" />
          </Campo>
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">Venda fechada só volta a ser aberta pelo administrador.</p>
        </>
      )}
      {tipo === "perdido" && (
        <>
          <Campo rotulo="Motivo" erro={erros.motivo}>
            <select value={f.motivo} onChange={mudar("motivo")} className="campo" autoFocus>
              <option value="" disabled>Escolha…</option>
              {Object.entries(MOTIVOS_PERDA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Campo>
          <Campo rotulo={f.motivo === "OUTRO" ? "Descreva o motivo" : "Detalhe (opcional)"} erro={erros.texto}>
            <input value={f.texto} onChange={mudar("texto")} maxLength={300} className="campo" />
          </Campo>
        </>
      )}
      {tipo === "reabrir" && (
        <Campo rotulo="Justificativa" erro={erros.justificativa} ajuda="Fica no histórico do orçamento.">
          <textarea value={f.justificativa} onChange={mudar("justificativa")} maxLength={300} className="campo min-h-20" autoFocus />
        </Campo>
      )}
      {tipo === "responsavel" && (
        <Campo rotulo={`Vendedor de ${FRENTES[card.frente]}`} erro={erros.vendedorId}>
          <select value={f.vendedorId} onChange={mudar("vendedorId")} className="campo">
            <option value="" disabled>Escolha…</option>
            {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
          </select>
        </Campo>
      )}
    </Modal>
  );
}

function textoEvento(e: Evento): string {
  const st = (s?: string) => (s && s in STATUS ? STATUS[s as Status] : s ?? "");
  switch (e.tipo) {
    case "CRIADO": return `Orçamento criado${e.observacao ? ` (${e.observacao})` : ""}`;
    case "STATUS": return `${st(e.de)} → ${st(e.para)}${e.observacao ? ` · ${e.observacao}` : ""}`;
    case "VALOR": return `${reais(e.valor)}${e.para ? ` · ${e.para.replace("proposta até ", "válida até ").replace(/(\d{4})-(\d{2})-(\d{2})/, "$3/$2/$1")}` : ""}`;
    case "RESPONSAVEL": return `Responsável: ${e.de} → ${e.para}`;
    case "ITENS": return `Itens alterados${e.observacao ? ` (${e.observacao})` : ""}`;
    case "REABERTO": return `Reaberto (${st(e.de)} → ${st(e.para)}): ${e.observacao ?? ""}`;
  }
}

/** Painel lateral com tudo do orçamento: cliente, itens, datas e histórico. */
function Gaveta({ detalhe: d, admin, fechar, enviarZap }: { detalhe: Detalhe; admin: boolean; fechar: () => void; enviarZap: () => Promise<boolean> }) {
  const c = d.card;
  const [enviandoZap, setEnviandoZap] = useState(false);

  async function dispararZap() {
    if (enviandoZap) return;
    setEnviandoZap(true);
    try {
      await enviarZap();
    } finally {
      setEnviandoZap(false);
    }
  }

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [fechar]);
  return (
    <div className="fixed inset-0 z-[85] flex justify-end bg-black/40" onClick={fechar}>
      <aside role="dialog" aria-label={`Orçamento de ${c.cliente.nome}`} onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-lg overflow-y-auto bg-areia p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="rotulo text-folha">{FRENTES[c.frente]} · {STATUS[c.status]}</p>
            <h2 className="mt-1 text-2xl font-extrabold">{c.cliente.nome}</h2>
            <p className="text-sm text-tinta/65">{c.cliente.cidade}{c.cliente.uf ? ` – ${c.cliente.uf}` : ""} · {telefone(c.cliente.whatsapp)}</p>
          </div>
          <button type="button" onClick={fechar} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-palha"><Icone nome="fechar" className="size-5" /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`https://wa.me/${c.cliente.whatsapp}`} target="_blank" rel="noopener" className="btn-zap !px-4 !py-2 text-sm"><Icone nome="zap" className="size-4" /> Conversar</a>
          {c.valorProposta != null && (c.podeOperar || admin) && (
            <button type="button" disabled={enviandoZap} onClick={dispararZap} className="btn-escuro !px-4 !py-2 text-sm disabled:opacity-60">
              <Icone nome="zap" className="size-4" /> {enviandoZap ? "Enviando…" : "Enviar proposta"}
            </button>
          )}
          <Link href={`/admin/clientes/${c.cliente.id}/`} className="btn bg-white !px-4 !py-2 text-sm text-tinta ring-1 ring-mata/15 hover:bg-palha">Ficha do cliente</Link>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <Info rotulo="Origem" valor={`${ORIGENS[c.origem]}${c.pedido ? ` · pedido nº ${c.pedido}` : ""}`} />
          <Info rotulo="Responsável" valor={c.vendedor?.nome ?? "Fila aberta"} />
          <Info rotulo="Chegou" valor={dataHoraBr(c.criadoEm)} />
          <Info rotulo="1ª resposta" valor={dataHoraBr(d.primeiraRespostaEm)} />
          {c.valorProposta != null && <Info rotulo="Proposta" valor={`${reais(c.valorProposta)} · até ${dataBr(c.validadeProposta)}`} />}
          {c.valorFinal != null && <Info rotulo="Venda" valor={`${reais(c.valorFinal)} · ${c.formaPagamento ? FORMAS_PAGAMENTO[c.formaPagamento] : ""}`} />}
          {c.entregaPrevista && <Info rotulo="Entrega prevista" valor={dataBr(c.entregaPrevista)} />}
          {c.motivoPerda && <Info rotulo="Motivo da perda" valor={`${MOTIVOS_PERDA[c.motivoPerda]}${d.motivoPerdaTexto ? `: ${d.motivoPerdaTexto}` : ""}`} />}
        </dl>

        <h3 className="mt-6 text-sm font-extrabold">Itens</h3>
        <ul className="mt-2 divide-y divide-mata/10 rounded-2xl bg-white ring-1 ring-mata/10">
          {c.itens.map((i, n) => (
            <li key={n} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span className="font-bold tabular-nums">{i.quantidade}x</span>
              <span className="flex-1">{i.produtoNome}</span>
              {i.produtoSlug && <a href={`/produtos/${i.produtoSlug}/`} target="_blank" className="text-xs font-bold text-folha hover:underline">ver</a>}
            </li>
          ))}
        </ul>
        {d.observacao && <p className="mt-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-mata/10"><span className="font-bold">Observação:</span> {d.observacao}</p>}

        <h3 className="mt-6 text-sm font-extrabold">Histórico</h3>
        <ol className="mt-2 space-y-3 border-l-2 border-mata/15 pl-4">
          {d.historico.map((e, n) => (
            <li key={n} className="relative text-sm">
              <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-folha" />
              <p className="font-semibold">{textoEvento(e)}</p>
              <p className="text-xs text-tinta/55">{dataHoraBr(e.em)} · {e.usuario?.nome ?? "Site"}</p>
            </li>
          ))}
        </ol>
        {!c.podeOperar && !admin && c.vendedor && <p className="mt-6 text-xs text-tinta/55">Somente leitura: este orçamento é de {c.vendedor.nome}.</p>}
      </aside>
    </div>
  );
}

function Info({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-mata/10">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-tinta/50">{rotulo}</dt>
      <dd className="mt-0.5 font-semibold">{valor}</dd>
    </div>
  );
}
