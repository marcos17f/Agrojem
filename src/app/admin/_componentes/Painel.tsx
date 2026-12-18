"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BarChart3,
  Calendar,
  ExternalLink,
  Home,
  LogOut,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Target,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { Icone } from "@/components/Icone";
import { Logo } from "@/components/Logo";
import { api } from "../_lib/api";
import { PERFIS } from "../_lib/crm";
import {
  buildNav,
  canAccessRoute,
  DEFAULT_TENANT_MODULES,
  findActiveNavItem,
  formatBadge,
  isNewSidebarEnabled,
  NAV_ITEMS,
  permissionsForRole,
  resolveLegacyRedirect,
  type ModuleKey,
  type NavBadges,
  type NavItem,
  type NavSection,
} from "../_lib/nav.config";
import type { Perfil, Sessao } from "../_lib/tipos";

type Aviso = { id: number; texto: string; tipo: "ok" | "erro" };
type Ctx = {
  sessao: Sessao | null;
  definirSessao: (sessao: Sessao | null) => void;
  avisar: (texto: string, tipo?: Aviso["tipo"]) => void;
  confirmar: (pergunta: string, botao?: string) => Promise<boolean>;
};

const Contexto = createContext<Ctx | null>(null);

/** Sessão, avisos (toasts) e confirmação para todas as telas do painel. */
export function usePainel(): Ctx {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePainel fora do <Painel>");
  return ctx;
}

const ICONES_LUCIDE: Record<string, LucideIcon> = {
  home: Home,
  target: Target,
  calendar: Calendar,
  "message-circle": MessageCircle,
  users: Users,
  megaphone: Megaphone,
  package: Package,
  wallet: Wallet,
  "bar-chart-3": BarChart3,
  settings: Settings,
};

function IconeNav({ nome, className = "shrink-0" }: { nome: string; className?: string }) {
  const Comp = ICONES_LUCIDE[nome] ?? Home;
  return <Comp size={19} strokeWidth={1.5} className={className} aria-hidden="true" />;
}

/** Menu legado mantido exclusivamente como fallback da feature flag NEW_SIDEBAR=false. */
const menuLegado: { href: string; rotulo: string; emoji: string; grupo: string; perfis: Perfil[] }[] = [
  { href: "/admin/", rotulo: "Início", emoji: "🏠", grupo: "Operação", perfis: ["ADMIN", "GERENTE", "VENDEDOR", "FINANCEIRO", "EDITOR"] },
  { href: "/admin/funil/", rotulo: "Funil de Vendas", emoji: "🎯", grupo: "Operação", perfis: ["ADMIN", "GERENTE", "VENDEDOR"] },
  { href: "/admin/agenda/", rotulo: "Agenda", emoji: "📅", grupo: "Operação", perfis: ["ADMIN", "GERENTE", "VENDEDOR"] },
  { href: "/admin/mensagens/", rotulo: "Mensagens & Chat", emoji: "💬", grupo: "Operação", perfis: ["ADMIN", "GERENTE", "VENDEDOR"] },
  { href: "/admin/lembretes/", rotulo: "Lembretes & Disparos", emoji: "⏰", grupo: "Operação", perfis: ["ADMIN", "GERENTE", "VENDEDOR"] },
  { href: "/admin/clientes/", rotulo: "Clientes & Carteira", emoji: "👥", grupo: "Clientes & Vendas", perfis: ["ADMIN", "GERENTE", "VENDEDOR"] },
  { href: "/admin/promocoes/", rotulo: "Promoções & Ofertas", emoji: "📢", grupo: "Clientes & Vendas", perfis: ["ADMIN", "GERENTE", "EDITOR"] },
  { href: "/admin/campanhas/", rotulo: "Campanhas", emoji: "📣", grupo: "Clientes & Vendas", perfis: ["ADMIN", "GERENTE"] },
  { href: "/admin/produtos/", rotulo: "Produtos & Catálogo", emoji: "🏷️", grupo: "Catálogo", perfis: ["ADMIN", "GERENTE", "VENDEDOR", "EDITOR"] },
  { href: "/admin/categorias/", rotulo: "Categorias", emoji: "📂", grupo: "Catálogo", perfis: ["ADMIN", "GERENTE", "EDITOR"] },
  { href: "/admin/financeiro/", rotulo: "Financeiro & Caixa", emoji: "💰", grupo: "Gestão", perfis: ["ADMIN", "FINANCEIRO"] },
  { href: "/admin/metricas/", rotulo: "Métricas & Relatórios", emoji: "📈", grupo: "Gestão", perfis: ["ADMIN", "GERENTE", "FINANCEIRO", "EDITOR"] },
  { href: "/admin/usuarios/", rotulo: "Usuários & Equipe", emoji: "👥", grupo: "Gestão", perfis: ["ADMIN"] },
  { href: "/admin/whatsapp/", rotulo: "Conexão WhatsApp", emoji: "📱", grupo: "Configurações", perfis: ["ADMIN"] },
  { href: "/admin/loja/", rotulo: "Loja & Site", emoji: "🏪", grupo: "Configurações", perfis: ["ADMIN"] },
  { href: "/admin/configuracoes-funil/", rotulo: "Configurações do Funil", emoji: "⚙️", grupo: "Configurações", perfis: ["ADMIN"] },
];

const IDS_MOBILE_FIXOS = ["inicio", "funil", "conversas", "agenda"];
const SECOES_PRINCIPAIS: NavSection[] = ["main", "secondary", "management"];

function iniciaisDe(nome?: string): string {
  if (!nome) return "U";
  const partes = nome.trim().split(/\s+/);
  const primeiro = partes[0] ?? "";
  const ultimo = partes[partes.length - 1] ?? "";
  if (partes.length <= 1) return primeiro.slice(0, 2).toUpperCase() || "U";
  return `${primeiro[0] ?? ""}${ultimo[0] ?? ""}`.toUpperCase() || "U";
}

function normalizarRota(r: string): string {
  return (r.split("?")[0] ?? "").replace(/\/+$/, "") || "/";
}

export function Painel({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const router = useRouter();
  const naLogin = caminho.startsWith("/admin/login");
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [erroSessao, setErroSessao] = useState<string | null>(null);
  const [tentativaSessao, setTentativaSessao] = useState(0);
  const [menuAberto, setMenuAberto] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [recolhida, setRecolhida] = useState(false);
  const [usarNovaSidebar, setUsarNovaSidebar] = useState(true);
  const [badges, setBadges] = useState<NavBadges>({ funilAbertos: 0, agendaHoje: 0, conversasNaoLidas: 0 });
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [pergunta, setPergunta] = useState<{ texto: string; botao: string } | null>(null);
  const resposta = useRef<(sim: boolean) => void>(() => {});
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setUsarNovaSidebar(isNewSidebarEnabled());
  }, []);

  const definirSessao = useCallback((nova: Sessao | null) => {
    setSessao(nova);
    if (nova) setErroSessao(null);
  }, []);

  useEffect(() => {
    if (naLogin || sessao) return;
    const ctrl = new AbortController();
    setErroSessao(null);
    api<Sessao>("/auth/eu", { signal: ctrl.signal })
      .then((s) => {
        if (!ctrl.signal.aborted) {
          setSessao(s);
          setErroSessao(null);
        }
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return;
        setErroSessao(e instanceof Error ? e.message : "Não foi possível carregar sua sessão.");
      });
    return () => ctrl.abort();
  }, [naLogin, sessao, tentativaSessao]);

  // Carrega preferência de recolhimento da sidebar por usuário
  useEffect(() => {
    if (!sessao) return;
    try {
      const salvo = window.localStorage.getItem(`agrojem_sidebar_recolhida:${sessao.id}`);
      if (salvo !== null) setRecolhida(salvo === "1");
    } catch {
      // ignora erro de localStorage
    }
  }, [sessao]);

  const alternarRecolhida = useCallback(() => {
    setRecolhida((atual) => {
      const novo = !atual;
      try {
        if (sessao) window.localStorage.setItem(`agrojem_sidebar_recolhida:${sessao.id}`, novo ? "1" : "0");
      } catch {
        // ignora erro de localStorage
      }
      return novo;
    });
  }, [sessao]);

  useEffect(() => {
    setMenuAberto(false);
    setMaisAberto(false);
  }, [caminho]);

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
    const el = dialogo.current;
    if (!el) return;
    if (pergunta) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [pergunta]);

  // Módulos do tenant e permissões do usuário
  const modulosTenant = useMemo<ModuleKey[]>(
    () => (sessao?.modulos as ModuleKey[] | undefined) ?? DEFAULT_TENANT_MODULES,
    [sessao],
  );
  const permissoesUsuario = useMemo<string[]>(
    () => sessao?.permissoes ?? permissionsForRole(sessao?.perfil),
    [sessao],
  );

  // Itens filtrados pela função pura buildNav
  const itensVisiveis = useMemo(
    () => (sessao ? buildNav(NAV_ITEMS, modulosTenant, permissoesUsuario) : []),
    [sessao, modulosTenant, permissoesUsuario],
  );

  const rotaAutorizada = useMemo(
    () => (naLogin ? true : !!sessao && canAccessRoute(caminho, NAV_ITEMS, modulosTenant, permissoesUsuario)),
    [naLogin, sessao, caminho, modulosTenant, permissoesUsuario],
  );

  // Redirecionamento client-side de rotas antigas e Guard RBAC de rota
  useEffect(() => {
    if (naLogin) return;
    if (usarNovaSidebar) {
      const destinoLegado = resolveLegacyRedirect(caminho);
      if (destinoLegado && destinoLegado !== caminho) {
        router.replace(destinoLegado);
        return;
      }
    }
    if (!sessao) return;
    if (!rotaAutorizada) {
      avisar("Você não tem permissão para acessar esta área.", "erro");
      router.replace("/admin/");
    }
  }, [naLogin, usarNovaSidebar, caminho, sessao, rotaAutorizada, router, avisar]);

  // Polling único de badges a cada 60s
  useEffect(() => {
    if (naLogin || !sessao) return;
    let ativo = true;
    const buscarBadges = () => {
      // aba escondida não consulta: um painel esquecido aberto mantinha API e Neon acordados 24h (estourou as 100 CU-h)
      if (document.visibilityState !== "visible") return;
      api<NavBadges>("/admin/nav/badges")
        .then((b) => {
          if (ativo && b) setBadges(b);
        })
        .catch(() => {});
    };
    buscarBadges();
    const timer = window.setInterval(buscarBadges, 60_000);
    document.addEventListener("visibilitychange", buscarBadges);
    return () => {
      ativo = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", buscarBadges);
    };
  }, [naLogin, sessao]);

  // Telemetria simples nav_click
  const registrarClique = useCallback(
    (itemId: string) => {
      if (!sessao) return;
      const payload = {
        itemId,
        userRole: sessao.perfil,
        timestamp: new Date().toISOString(),
      };
      api("/admin/nav/telemetria", { metodo: "POST", corpo: payload }).catch(() => {});
    },
    [sessao],
  );

  function responder(sim: boolean) {
    setPergunta(null);
    resposta.current(sim);
  }

  async function sair() {
    await api("/auth/logout", { metodo: "POST" }).catch(() => {});
    setSessao(null);
    router.replace("/admin/login/");
  }

  const itemAtivo = useMemo(
    () => findActiveNavItem(caminho, itensVisiveis),
    [caminho, itensVisiveis],
  );

  const blocosMenu = useMemo(
    () =>
      SECOES_PRINCIPAIS
        .map((sec) => itensVisiveis.filter((i) => i.section === sec))
        .filter((bloco) => bloco.length > 0),
    [itensVisiveis],
  );
  const itensRodape = useMemo(
    () => itensVisiveis.filter((i) => i.section === "footer"),
    [itensVisiveis],
  );

  // Itens da bottom navigation mobile (<768px)
  const itensMobilePrincipais = useMemo(
    () => IDS_MOBILE_FIXOS.map((id) => itensVisiveis.find((i) => i.id === id)).filter((i): i is NavItem => !!i),
    [itensVisiveis],
  );
  const itensMobileMais = useMemo(
    () => itensVisiveis.filter((i) => !IDS_MOBILE_FIXOS.includes(i.id)),
    [itensVisiveis],
  );

  function renderizarItemSidebar(item: NavItem) {
    const ativo = itemAtivo?.id === item.id;
    const textoBadge = item.badge ? formatBadge(badges[item.badge]) : null;
    return (
      <Link
        key={item.id}
        href={item.route}
        title={recolhida ? item.label : undefined}
        aria-label={recolhida ? item.label : undefined}
        aria-current={ativo ? "page" : undefined}
        onClick={() => registrarClique(item.id)}
        className={`group relative flex h-10 w-full items-center rounded-lg text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-broto ${
          recolhida ? "justify-center px-0" : "gap-3 px-3"
        } ${
          ativo
            ? "bg-white/10 text-broto before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-broto"
            : "text-gray-300 hover:bg-white/5 hover:text-white"
        }`}
      >
        <IconeNav nome={item.icon} className={ativo ? "text-broto" : "text-gray-300 group-hover:text-white"} />
        {!recolhida && <span className="truncate">{item.label}</span>}
        {!recolhida && textoBadge && (
          <span
            aria-label={`${textoBadge} pendentes`}
            className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
              ativo ? "bg-broto text-mata" : "bg-white/15 text-white"
            }`}
          >
            {textoBadge}
          </span>
        )}
        {recolhida && textoBadge && (
          <span
            aria-label={`${textoBadge} pendentes`}
            className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-broto px-1 text-[10px] font-extrabold leading-none text-mata"
          >
            {textoBadge}
          </span>
        )}
        {recolhida && (
          <span
            role="tooltip"
            className="pointer-events-none invisible absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-mata-2 px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-lg ring-1 ring-white/15 transition group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
          >
            {item.label}
          </span>
        )}
      </Link>
    );
  }

  const valorContexto = useMemo<Ctx>(
    () => ({ sessao, definirSessao, avisar, confirmar }),
    [sessao, definirSessao, avisar, confirmar],
  );

  const conteudoProtegido = erroSessao ? (
    <div role="alert" className="mx-auto max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
      <p className="font-bold text-red-700">{erroSessao}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setTentativaSessao((n) => n + 1)} className="btn-escuro text-sm">
          Tentar novamente
        </button>
        <Link href="/admin/login/" className="btn bg-palha text-sm text-tinta hover:bg-areia">
          Ir para o login
        </Link>
      </div>
    </div>
  ) : !rotaAutorizada ? (
    <p className="text-tinta/60">Carregando…</p>
  ) : (
    children
  );

  return (
    <Contexto.Provider value={valorContexto}>
      <div className="fixed inset-0 z-[80] overflow-y-auto bg-areia text-tinta">
        {naLogin ? (
          children
        ) : !usarNovaSidebar ? (
          /* Fallback para a sidebar antiga caso a feature flag NEW_SIDEBAR esteja desligada */
          <div className="lg:grid lg:min-h-full lg:grid-cols-[16rem_1fr]">
            <aside className="bg-mata text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-4">
                <Link href="/admin/" aria-label="Painel"><Logo /></Link>
                <button type="button" className="rounded-full p-2 hover:bg-white/10 lg:hidden" aria-label="Abrir menu" aria-expanded={menuAberto} onClick={() => setMenuAberto((v) => !v)}>
                  <Icone nome={menuAberto ? "fechar" : "menu"} className="size-6" />
                </button>
              </div>
              <nav className={`${menuAberto ? "block" : "hidden"} px-3 pb-4 lg:block`} aria-label="Menu principal">
                {menuLegado.filter((m) => sessao && m.perfis.includes(sessao.perfil)).map((m, i, lista) => {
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
            <div className="min-w-0 px-4 py-6 sm:px-8 sm:py-10">{conteudoProtegido}</div>
          </div>
        ) : (
          /* Nova Sidebar + Abas Internas + Bottom Navigation Mobile */
          <div className={`min-h-full md:grid ${recolhida ? "md:grid-cols-[4rem_1fr]" : "md:grid-cols-[15.5rem_1fr]"} transition-[grid-template-columns] duration-200`}>
            {/* Topbar Mobile (<768px) */}
            <header className="sticky top-0 z-30 flex items-center justify-between bg-mata px-4 py-3 text-white md:hidden">
              <Link href="/admin/" aria-label="Início do painel"><Logo /></Link>
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-gray-200 hover:bg-white/20"
                >
                  Ver site <ExternalLink size={13} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </div>
            </header>

            {/* Sidebar Desktop (>=768px) */}
            <aside
              className="hidden bg-mata text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-white/10"
              aria-label="Barra lateral"
            >
              <div className={`flex h-16 shrink-0 items-center border-b border-white/10 ${recolhida ? "justify-center px-2" : "justify-between px-4"}`}>
                {!recolhida && (
                  <Link href="/admin/" aria-label="Painel Agrojem" className="min-w-0 truncate">
                    <Logo />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={alternarRecolhida}
                  aria-label={recolhida ? "Expandir menu lateral" : "Recolher menu lateral"}
                  title={recolhida ? "Expandir menu lateral" : "Recolher menu lateral"}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-broto"
                >
                  {recolhida ? <PanelLeftOpen size={18} strokeWidth={1.5} /> : <PanelLeftClose size={18} strokeWidth={1.5} />}
                </button>
              </div>

              <nav
                aria-label="Menu principal"
                className="flex flex-1 flex-col overflow-y-auto px-2 py-3"
              >
                <div className="space-y-0.5">
                  {blocosMenu.map((bloco, indiceBloco) => (
                    <Fragment key={indiceBloco}>
                      {indiceBloco > 0 && <hr className="my-2 border-white/10" />}
                      {bloco.map((item) => renderizarItemSidebar(item))}
                    </Fragment>
                  ))}
                </div>

                {/* Rodapé fixo: Configurações + Perfil do usuário */}
                <div className="mt-auto pt-3">
                  {itensRodape.length > 0 && (
                    <div className="mb-2 border-t border-white/10 pt-2">
                      {itensRodape.map((item) => renderizarItemSidebar(item))}
                    </div>
                  )}

                  <div className={`border-t border-white/10 pt-3 ${recolhida ? "flex flex-col items-center gap-2" : "px-1"}`}>
                    {sessao && (
                      <div className={`flex items-center ${recolhida ? "justify-center" : "gap-2.5"}`}>
                        <div
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-folha text-xs font-extrabold text-white ring-1 ring-broto/40"
                          aria-hidden="true"
                          title={`${sessao.nome} (${PERFIS[sessao.perfil]})`}
                        >
                          {iniciaisDe(sessao.nome)}
                        </div>
                        {!recolhida && (
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">{sessao.nome}</p>
                            <p className="truncate text-[11px] text-gray-300">{PERFIS[sessao.perfil]}</p>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={sair}
                          title="Sair da conta"
                          aria-label="Sair"
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-broto"
                        >
                          <LogOut size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    )}
                    {!recolhida && (
                      <div className="mt-2.5 flex items-center justify-between px-0.5">
                        <Link
                          href="/"
                          target="_blank"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 transition hover:text-broto"
                        >
                          <ExternalLink size={13} strokeWidth={1.5} aria-hidden="true" />
                          Ver site
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </nav>
            </aside>

            {/* Área de conteúdo principal + Abas internas */}
            <div className="min-w-0 pb-24 md:pb-10">
              {itemAtivo?.children && itemAtivo.children.length > 0 && (
                <div className="sticky top-0 z-20 border-b border-mata/10 bg-areia/95 px-4 pt-3 backdrop-blur sm:px-8">
                  <nav aria-label={`Seções de ${itemAtivo.label}`} className="flex gap-1 overflow-x-auto">
                    {itemAtivo.children.map((aba) => {
                      const normCaminho = normalizarRota(resolveLegacyRedirect(caminho) ?? caminho);
                      const normAba = normalizarRota(aba.route);
                      const abaAtiva =
                        normAba === "/admin/produtos"
                          ? normCaminho === "/admin/produtos" ||
                            (normCaminho.startsWith("/admin/produtos/") && !normCaminho.startsWith("/admin/produtos/categorias"))
                          : normCaminho === normAba || normCaminho.startsWith(`${normAba}/`);
                      return (
                        <Link
                          key={aba.id}
                          href={aba.route}
                          aria-current={abaAtiva ? "page" : undefined}
                          onClick={() => registrarClique(aba.id)}
                          className={`relative whitespace-nowrap rounded-t-xl px-4 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-mata ${
                            abaAtiva
                              ? "bg-white text-mata shadow-xs ring-1 ring-mata/10 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-folha"
                              : "text-tinta/70 hover:bg-white/60 hover:text-mata"
                          }`}
                        >
                          {aba.label}
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              )}

              <main className="px-4 py-6 sm:px-8 sm:py-10">{conteudoProtegido}</main>
            </div>

            {/* Bottom Navigation Mobile (<768px) */}
            <nav
              aria-label="Navegação inferior"
              className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch justify-around border-t border-white/10 bg-mata px-1 text-white md:hidden"
            >
              {itensMobilePrincipais.map((item) => {
                const ativo = itemAtivo?.id === item.id && !maisAberto;
                const textoBadge = item.badge ? formatBadge(badges[item.badge]) : null;
                return (
                  <Link
                    key={item.id}
                    href={item.route}
                    aria-current={ativo ? "page" : undefined}
                    onClick={() => registrarClique(item.id)}
                    className={`relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                      ativo ? "text-broto" : "text-gray-300 hover:text-white"
                    }`}
                  >
                    <IconeNav nome={item.icon} />
                    <span className="truncate">{item.label}</span>
                    {textoBadge && (
                      <span className="absolute right-3 top-1.5 rounded-full bg-broto px-1.5 py-0.2 text-[10px] font-extrabold text-mata">
                        {textoBadge}
                      </span>
                    )}
                  </Link>
                );
              })}
              <button
                type="button"
                aria-expanded={maisAberto}
                aria-label="Mais opções do menu"
                onClick={() => setMaisAberto((v) => !v)}
                className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  maisAberto ? "text-broto" : "text-gray-300 hover:text-white"
                }`}
              >
                {maisAberto ? <X size={19} strokeWidth={1.5} /> : <MoreHorizontal size={19} strokeWidth={1.5} />}
                <span>Mais</span>
              </button>
            </nav>

            {/* Gaveta "Mais" no Mobile (<768px) */}
            {maisAberto && (
              <div
                className="fixed inset-0 bottom-16 z-30 flex flex-col justify-end bg-black/50 md:hidden"
                onClick={() => setMaisAberto(false)}
              >
                <div
                  className="max-h-[75vh] overflow-y-auto rounded-t-3xl bg-mata p-4 text-white shadow-2xl ring-1 ring-white/15"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                    {sessao ? (
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-8 items-center justify-center rounded-full bg-folha text-xs font-extrabold text-white">
                          {iniciaisDe(sessao.nome)}
                        </div>
                        <div>
                          <p className="text-sm font-bold">{sessao.nome}</p>
                          <p className="text-xs text-gray-300">{PERFIS[sessao.perfil]}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm font-bold">Mais opções</span>
                    )}
                    <button
                      type="button"
                      onClick={sair}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-gray-200 hover:bg-white/20"
                    >
                      <LogOut size={14} strokeWidth={1.5} /> Sair
                    </button>
                  </div>
                  <div className="space-y-1">
                    {itensMobileMais.map((item) => {
                      const ativo = itemAtivo?.id === item.id;
                      return (
                        <Link
                          key={item.id}
                          href={item.route}
                          aria-current={ativo ? "page" : undefined}
                          onClick={() => {
                            registrarClique(item.id);
                            setMaisAberto(false);
                          }}
                          className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${
                            ativo ? "bg-white/10 text-broto" : "text-gray-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <IconeNav nome={item.icon} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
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
