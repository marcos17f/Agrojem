"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { Logo } from "@/components/Logo";
import { api } from "../_lib/api";
import type { Perfil, Sessao } from "../_lib/tipos";
import { PERFIS } from "../_lib/crm";

type Aviso = { id: number; texto: string; tipo: "ok" | "erro" };
type Ctx = {
  sessao: Sessao | null;
  avisar: (texto: string, tipo?: Aviso["tipo"]) => void;
  confirmar: (pergunta: string, botao?: string) => Promise<boolean>;
};

const Contexto = createContext<Ctx | null>(null);

/** Sessão, avisos (toasts) e confirmação para todas as telas do painel. Paralelo Angular: um serviço injetado no módulo admin. */
export function usePainel(): Ctx {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePainel fora do <Painel>");
  return ctx;
}

/** Menu por perfil. É só atalho: quem barra de verdade é a API (403), conferindo o perfil em cada chamada. */
// Emoji + rótulo, em grupos (o cabeçalho do grupo some quando o perfil não vê nenhum item dele).
// Só páginas que existem no agrojem: nada de item sem tela (link morto).
const menu: { href: string; rotulo: string; emoji: string; grupo: string; perfis: Perfil[] }[] = [
  { href: "/admin/", rotulo: "Início", emoji: "🏠", grupo: "Operação", perfis: ["ADMIN", "EDITOR"] },
  { href: "/admin/funil/", rotulo: "Funil de Vendas", emoji: "🎯", grupo: "Operação", perfis: ["ADMIN", "VENDEDOR"] },
  { href: "/admin/agenda/", rotulo: "Agenda", emoji: "📅", grupo: "Operação", perfis: ["ADMIN", "VENDEDOR"] },
  { href: "/admin/mensagens/", rotulo: "Mensagens & Chat", emoji: "💬", grupo: "Operação", perfis: ["ADMIN", "VENDEDOR"] },
  { href: "/admin/lembretes/", rotulo: "Lembretes & Disparos", emoji: "⏰", grupo: "Operação", perfis: ["ADMIN", "VENDEDOR"] },
  { href: "/admin/clientes/", rotulo: "Clientes & Carteira", emoji: "👥", grupo: "Clientes & Vendas", perfis: ["ADMIN", "VENDEDOR"] },
  { href: "/admin/promocoes/", rotulo: "Promoções & Ofertas", emoji: "📢", grupo: "Clientes & Vendas", perfis: ["ADMIN", "EDITOR"] },
  { href: "/admin/campanhas/", rotulo: "Campanhas", emoji: "📣", grupo: "Clientes & Vendas", perfis: ["ADMIN"] },
  { href: "/admin/produtos/", rotulo: "Produtos & Catálogo", emoji: "🏷️", grupo: "Catálogo", perfis: ["ADMIN", "EDITOR"] },
  { href: "/admin/categorias/", rotulo: "Categorias", emoji: "📂", grupo: "Catálogo", perfis: ["ADMIN", "EDITOR"] },
  { href: "/admin/financeiro/", rotulo: "Financeiro & Caixa", emoji: "💰", grupo: "Gestão", perfis: ["ADMIN"] },
  { href: "/admin/metricas/", rotulo: "Métricas & Relatórios", emoji: "📈", grupo: "Gestão", perfis: ["ADMIN", "EDITOR"] },
  { href: "/admin/usuarios/", rotulo: "Usuários & Equipe", emoji: "👥", grupo: "Gestão", perfis: ["ADMIN"] },
  { href: "/admin/whatsapp/", rotulo: "Conexão WhatsApp", emoji: "📱", grupo: "Configurações", perfis: ["ADMIN"] },
  { href: "/admin/loja/", rotulo: "Loja & Site", emoji: "🏪", grupo: "Configurações", perfis: ["ADMIN"] },
  { href: "/admin/configuracoes-funil/", rotulo: "Configurações do Funil", emoji: "⚙️", grupo: "Configurações", perfis: ["ADMIN"] },
];

/**
 * Casca do painel. Fica numa camada de tela cheia por cima do layout do site, assim o painel não precisou
 * mexer em nenhum arquivo das páginas públicas (cabeçalho e rodapé do site ficam escondidos atrás).
 */
export function Painel({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const router = useRouter();
  const naLogin = caminho.startsWith("/admin/login");
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [pergunta, setPergunta] = useState<{ texto: string; botao: string } | null>(null);
  const resposta = useRef<(sim: boolean) => void>(() => {});
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!naLogin) api<Sessao>("/auth/eu").then(setSessao).catch(() => {});
  }, [naLogin]);

  useEffect(() => setMenuAberto(false), [caminho]);

  const avisar = useCallback((texto: string, tipo: Aviso["tipo"] = "ok") => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a, { id, texto, tipo }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4500);
  }, []);

  const confirmar = useCallback((texto: string, botao = "Confirmar") => {
    setPergunta({ texto, botao });
    return new Promise<boolean>((resolve) => (resposta.current = resolve));
  }, []);

  useEffect(() => {
    if (pergunta) dialogo.current?.showModal();
    else dialogo.current?.close();
  }, [pergunta]);

  function responder(sim: boolean) {
    setPergunta(null);
    resposta.current(sim);
  }

  async function sair() {
    await api("/auth/logout", { metodo: "POST" }).catch(() => {});
    router.replace("/admin/login/");
  }

  return (
    <Contexto.Provider value={{ sessao, avisar, confirmar }}>
      <div className="fixed inset-0 z-[80] overflow-y-auto bg-areia text-tinta">
        {naLogin ? (
          children
        ) : (
          <div className="lg:grid lg:min-h-full lg:grid-cols-[16rem_1fr]">
            <aside className="bg-mata text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-4">
                <Link href="/admin/" aria-label="Painel"><Logo /></Link>
                <button type="button" className="rounded-full p-2 hover:bg-white/10 lg:hidden" aria-label="Abrir menu" aria-expanded={menuAberto} onClick={() => setMenuAberto((v) => !v)}>
                  <Icone nome={menuAberto ? "fechar" : "menu"} className="size-6" />
                </button>
              </div>
              <nav className={`${menuAberto ? "block" : "hidden"} px-3 pb-4 lg:block`} aria-label="Painel">
                {menu.filter((m) => sessao && m.perfis.includes(sessao.perfil)).map((m, i, lista) => {
                  // "Início" (/admin/) é prefixo de tudo: só fica ativo na própria página
                  const ativo = m.href === "/admin/" ? caminho.replace(/\/$/, "") === "/admin" : caminho.startsWith(m.href);
                  return (
                    <Fragment key={m.href}>
                      {m.grupo !== lista[i - 1]?.grupo && <p className="rotulo px-3 pb-1 pt-4 text-broto first:pt-1">{m.grupo}</p>}
                      <Link href={m.href} aria-current={ativo ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${ativo ? "bg-white/15 text-white" : "text-white/75 hover:bg-white/10"}`}>
                        <span className="w-5 text-center text-base leading-none" aria-hidden>{m.emoji}</span> {m.rotulo}
                      </Link>
                    </Fragment>
                  );
                })}
                <div className="mt-6 border-t border-white/10 px-3 pt-4 text-sm">
                  {sessao && <p className="font-semibold">{sessao.nome}<span className="block text-xs text-white/60">{PERFIS[sessao.perfil]}</span></p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/" target="_blank" className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">Ver site</Link>
                    <button type="button" onClick={sair} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">Sair</button>
                  </div>
                </div>
              </nav>
            </aside>
            <div className="min-w-0 px-4 py-6 sm:px-8 sm:py-10">{children}</div>
          </div>
        )}

        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4" aria-live="polite">
          {avisos.map((a) => (
            <p key={a.id} role={a.tipo === "erro" ? "alert" : "status"} className={`pointer-events-auto max-w-md rounded-2xl px-5 py-3 text-sm font-semibold shadow-xl ${a.tipo === "erro" ? "bg-red-700 text-white" : "bg-mata text-white"}`}>
              {a.texto}
            </p>
          ))}
        </div>

        <dialog ref={dialogo} onCancel={() => responder(false)} className="m-auto w-[min(92vw,26rem)] rounded-3xl p-6 backdrop:bg-black/50">
          <p className="text-base font-semibold">{pergunta?.texto}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn bg-palha text-tinta hover:bg-areia" onClick={() => responder(false)}>Cancelar</button>
            <button type="button" className="btn-escuro" onClick={() => responder(true)} autoFocus>{pergunta?.botao}</button>
          </div>
        </dialog>
      </div>
    </Contexto.Provider>
  );
}

/** Rótulo + campo + erro, no padrão visual do site (classes "campo" e "rotulo"). */
export function Campo({ rotulo, erro, ajuda, children }: { rotulo: string; erro?: string; ajuda?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-bold text-tinta/80">{rotulo}</span>
      {children}
      {ajuda && !erro && <span className="block text-xs text-tinta/55">{ajuda}</span>}
      {erro && <span className="block text-xs font-semibold text-red-700">{erro}</span>}
    </label>
  );
}

export function Titulo({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="titulo text-4xl text-mata sm:text-5xl">{titulo}</h1>
        {texto && <p className="mt-2 text-sm text-tinta/65">{texto}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
