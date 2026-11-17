import type { Perfil } from "./tipos";

export type NavSection = "main" | "secondary" | "management" | "footer";

export type ModuleKey =
  | "core"
  | "crm"
  | "marketing"
  | "catalogo"
  | "financeiro"
  | "relatorios"
  | "configuracoes";

export type BadgeKey = "funilAbertos" | "agendaHoje" | "conversasNaoLidas";

export interface NavTab {
  id: string;
  label: string;
  route: string;
  module?: ModuleKey;
  permission?: string;
}

export interface NavItem {
  id: string;
  label: string;
  icon: string;              // nome do ícone Lucide
  route: string;
  section: NavSection;
  module?: ModuleKey;        // módulo contratado pelo tenant
  permission?: string;       // permissão exigida do usuário
  badge?: BadgeKey;          // contador dinâmico
  children?: NavTab[];       // renderizados como abas na página
}

export type NavBadges = Record<BadgeKey, number>;

/** Todos os módulos disponíveis na plataforma (multi-tenant). */
export const DEFAULT_TENANT_MODULES: ModuleKey[] = [
  "core",
  "crm",
  "marketing",
  "catalogo",
  "financeiro",
  "relatorios",
  "configuracoes",
];

/**
 * Matriz RBAC por perfil:
 * - ADMIN: vê os 9 itens operacionais/gerenciais + Configurações (10 itens no total).
 * - GERENTE: vê Operação, Marketing, Produtos e Relatórios (8 itens).
 * - VENDEDOR: vê exatamente 5 itens na sidebar (Início, Funil, Agenda, Conversas, Clientes) e tem leitura no catálogo ("produtos:ler").
 * - FINANCEIRO: vê Início, Financeiro e Relatórios (3 itens).
 * - EDITOR (perfil legado do site): vê Início, Marketing (Promoções), Produtos e Relatórios.
 */
export const ROLE_PERMISSIONS: Record<Perfil, string[]> = {
  ADMIN: [
    "inicio:ver",
    "funil:ver",
    "agenda:ver",
    "conversas:ver",
    "clientes:ver",
    "marketing:ver",
    "campanhas:ver",
    "promocoes:ver",
    "automacoes:ver",
    "produtos:gerenciar",
    "produtos:ler",
    "categorias:gerenciar",
    "financeiro:ver",
    "relatorios:ver",
    "configuracoes:ver",
  ],
  GERENTE: [
    "inicio:ver",
    "funil:ver",
    "agenda:ver",
    "conversas:ver",
    "clientes:ver",
    "marketing:ver",
    "campanhas:ver",
    "promocoes:ver",
    "automacoes:ver",
    "produtos:gerenciar",
    "produtos:ler",
    "categorias:gerenciar",
    "relatorios:ver",
  ],
  VENDEDOR: [
    "inicio:ver",
    "funil:ver",
    "agenda:ver",
    "conversas:ver",
    "clientes:ver",
    "produtos:ler",
  ],
  FINANCEIRO: [
    "inicio:ver",
    "financeiro:ver",
    "relatorios:ver",
  ],
  EDITOR: [
    "inicio:ver",
    "marketing:ver",
    "promocoes:ver",
    "produtos:gerenciar",
    "produtos:ler",
    "categorias:gerenciar",
    "relatorios:ver",
  ],
};

export function permissionsForRole(perfil?: Perfil | null): string[] {
  if (!perfil) return [];
  return ROLE_PERMISSIONS[perfil] ?? [];
}

/** Configuração única da navegação (alimenta a sidebar, o bottom nav mobile, as abas internas e os guards de rota). */
export const NAV_ITEMS: NavItem[] = [
  {
    id: "inicio",
    label: "Início",
    icon: "home",
    route: "/admin/",
    section: "main",
    module: "core",
    permission: "inicio:ver",
  },
  {
    id: "funil",
    label: "Funil",
    icon: "target",
    route: "/admin/funil/",
    section: "main",
    module: "crm",
    permission: "funil:ver",
    badge: "funilAbertos",
  },
  {
    id: "agenda",
    label: "Agenda",
    icon: "calendar",
    route: "/admin/agenda/",
    section: "main",
    module: "crm",
    permission: "agenda:ver",
    badge: "agendaHoje",
  },
  {
    id: "conversas",
    label: "Conversas",
    icon: "message-circle",
    route: "/admin/conversas/",
    section: "main",
    module: "crm",
    permission: "conversas:ver",
    badge: "conversasNaoLidas",
  },
  {
    id: "clientes",
    label: "Clientes",
    icon: "users",
    route: "/admin/clientes/",
    section: "main",
    module: "crm",
    permission: "clientes:ver",
  },
  {
    id: "marketing",
    label: "Marketing",
    icon: "megaphone",
    route: "/admin/marketing/campanhas/",
    section: "secondary",
    module: "marketing",
    permission: "marketing:ver",
    children: [
      {
        id: "marketing-campanhas",
        label: "Campanhas",
        route: "/admin/marketing/campanhas/",
        module: "marketing",
        permission: "campanhas:ver",
      },
      {
        id: "marketing-promocoes",
        label: "Promoções",
        route: "/admin/marketing/promocoes/",
        module: "marketing",
        permission: "promocoes:ver",
      },
      {
        id: "marketing-automacoes",
        label: "Automações",
        route: "/admin/marketing/automacoes/",
        module: "marketing",
        permission: "automacoes:ver",
      },
    ],
  },
  {
    id: "produtos",
    label: "Produtos",
    icon: "package",
    route: "/admin/produtos/",
    section: "secondary",
    module: "catalogo",
    permission: "produtos:gerenciar",
    children: [
      {
        id: "produtos-catalogo",
        label: "Produtos",
        route: "/admin/produtos/",
        module: "catalogo",
        permission: "produtos:gerenciar",
      },
      {
        id: "produtos-categorias",
        label: "Categorias",
        route: "/admin/produtos/categorias/",
        module: "catalogo",
        permission: "categorias:gerenciar",
      },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    icon: "wallet",
    route: "/admin/financeiro/",
    section: "management",
    module: "financeiro",
    permission: "financeiro:ver",
  },
  {
    id: "relatorios",
    label: "Relatórios",
    icon: "bar-chart-3",
    route: "/admin/relatorios/",
    section: "management",
    module: "relatorios",
    permission: "relatorios:ver",
  },
  {
    id: "configuracoes",
    label: "Configurações",
    icon: "settings",
    route: "/admin/configuracoes/equipe/",
    section: "footer",
    module: "configuracoes",
    permission: "configuracoes:ver",
    children: [
      {
        id: "config-equipe",
        label: "Equipe",
        route: "/admin/configuracoes/equipe/",
        module: "configuracoes",
        permission: "configuracoes:ver",
      },
      {
        id: "config-whatsapp",
        label: "WhatsApp",
        route: "/admin/configuracoes/whatsapp/",
        module: "configuracoes",
        permission: "configuracoes:ver",
      },
      {
        id: "config-loja",
        label: "Loja & Site",
        route: "/admin/configuracoes/loja/",
        module: "configuracoes",
        permission: "configuracoes:ver",
      },
      {
        id: "config-funil",
        label: "Funil",
        route: "/admin/configuracoes/funil/",
        module: "configuracoes",
        permission: "configuracoes:ver",
      },
    ],
  },
];

/** Mapeamento das rotas legadas para as novas rotas com abas. */
export const LEGACY_ROUTE_REDIRECTS: Record<string, string> = {
  "/admin/mensagens": "/admin/conversas/",
  "/admin/lembretes": "/admin/marketing/automacoes/",
  "/admin/promocoes": "/admin/marketing/promocoes/",
  "/admin/promocoes/nova": "/admin/marketing/promocoes/nova/",
  "/admin/campanhas": "/admin/marketing/campanhas/",
  "/admin/categorias": "/admin/produtos/categorias/",
  "/admin/metricas": "/admin/relatorios/",
  "/admin/usuarios": "/admin/configuracoes/equipe/",
  "/admin/whatsapp": "/admin/configuracoes/whatsapp/",
  "/admin/loja": "/admin/configuracoes/loja/",
  "/admin/configuracoes-funil": "/admin/configuracoes/funil/",
};

/**
 * Função pura: filtra os itens e abas da navegação conforme os módulos ativos do tenant e as permissões do usuário.
 */
export function buildNav(
  items: readonly NavItem[],
  tenantModules: readonly ModuleKey[],
  userPermissions: readonly string[],
): NavItem[] {
  const modSet = new Set<ModuleKey>(tenantModules);
  const permSet = new Set<string>(userPermissions);

  const resultado: NavItem[] = [];

  for (const item of items) {
    if (item.module && !modSet.has(item.module)) continue;
    if (item.permission && !permSet.has(item.permission)) continue;

    if (item.children && item.children.length > 0) {
      const abasVisiveis = item.children.filter(
        (tab) =>
          (!tab.module || modSet.has(tab.module)) &&
          (!tab.permission || permSet.has(tab.permission)),
      );
      const primeiraAba = abasVisiveis[0];
      if (!primeiraAba) continue;
      const rotaValida = abasVisiveis.some((t) => t.route === item.route)
        ? item.route
        : primeiraAba.route;
      resultado.push({
        ...item,
        route: rotaValida,
        children: abasVisiveis,
      });
    } else {
      resultado.push({ ...item });
    }
  }

  return resultado;
}

function normalizarCaminho(pathname: string): string {
  const limpo = (pathname.split("?")[0] ?? "").replace(/\/+$/, "");
  return limpo || "/";
}

/** Resolve se um caminho legado tem redirecionamento para a estrutura nova. */
export function resolveLegacyRedirect(pathname: string): string | null {
  const norm = normalizarCaminho(pathname);
  if (LEGACY_ROUTE_REDIRECTS[norm]) return LEGACY_ROUTE_REDIRECTS[norm];
  const matchPromoId = /^\/admin\/promocoes\/([^/]+)$/.exec(norm);
  if (matchPromoId && matchPromoId[1] !== "nova") {
    return `/admin/marketing/promocoes/${matchPromoId[1]}/`;
  }
  return null;
}

/** Descobre qual NavItem está ativo para a rota atual (usado para destacar item e exibir abas internas). */
export function findActiveNavItem(pathname: string, visibleItems: readonly NavItem[]): NavItem | undefined {
  const norm = normalizarCaminho(pathname);
  const canonico = normalizarCaminho(resolveLegacyRedirect(pathname) ?? pathname);

  for (const item of visibleItems) {
    const itemNorm = normalizarCaminho(item.route);
    if (item.id === "inicio") {
      if (norm === "/admin" || canonico === "/admin") return item;
      continue;
    }
    if (item.children && item.children.length > 0) {
      if (item.id === "marketing" && (canonico.startsWith("/admin/marketing") || norm.startsWith("/admin/promocoes") || norm.startsWith("/admin/campanhas") || norm.startsWith("/admin/lembretes"))) {
        return item;
      }
      if (item.id === "produtos" && (canonico.startsWith("/admin/produtos") || norm.startsWith("/admin/categorias"))) {
        return item;
      }
      if (item.id === "configuracoes" && (canonico.startsWith("/admin/configuracoes") || norm.startsWith("/admin/usuarios") || norm.startsWith("/admin/whatsapp") || norm.startsWith("/admin/loja"))) {
        return item;
      }
      if (item.children.some((t) => canonico.startsWith(normalizarCaminho(t.route)))) {
        return item;
      }
    }
    if (canonico === itemNorm || canonico.startsWith(`${itemNorm}/`)) {
      return item;
    }
  }
  return undefined;
}

/**
 * Guard puro de rota: decide se o usuário com determinadas permissões e módulos contratados pode acessar `pathname`.
 * Regra especial da matriz RBAC: Vendedor possui `produtos:ler`, podendo consultar `/admin/produtos/` em modo somente leitura,
 * mas não pode criar/editar produtos (`/admin/produtos/novo`, `/admin/produtos/[id]`) nem gerenciar categorias.
 */
export function canAccessRoute(
  pathname: string,
  items: readonly NavItem[],
  tenantModules: readonly ModuleKey[],
  userPermissions: readonly string[],
): boolean {
  const norm = normalizarCaminho(pathname);
  if (norm === "/admin/login" || norm.startsWith("/admin/login/")) return true;

  const canonico = normalizarCaminho(resolveLegacyRedirect(pathname) ?? pathname);
  const modSet = new Set<ModuleKey>(tenantModules);
  const permSet = new Set<string>(userPermissions);

  // Leitura do catálogo para vendedor (apenas a listagem de produtos)
  if (canonico === "/admin/produtos" && modSet.has("catalogo") && (permSet.has("produtos:gerenciar") || permSet.has("produtos:ler"))) {
    return true;
  }

  const visiveis = buildNav(items, tenantModules, userPermissions);

  // Checa primeiro abas filhas mais específicas (ex.: /admin/produtos/categorias vs /admin/produtos)
  for (const item of items) {
    if (item.children) {
      const abasOrdenadas = [...item.children].sort((a, b) => b.route.length - a.route.length);
      for (const tab of abasOrdenadas) {
        const tabNorm = normalizarCaminho(tab.route);
        if (canonico === tabNorm || canonico.startsWith(`${tabNorm}/`)) {
          const itemVisivel = visiveis.find((v) => v.id === item.id);
          return !!itemVisivel?.children?.some((c) => c.id === tab.id);
        }
      }
    }
  }

  // Checa itens de topo
  for (const item of items) {
    const itemNorm = normalizarCaminho(item.route);
    if (item.id === "inicio") {
      if (canonico === "/admin") {
        return visiveis.some((v) => v.id === "inicio");
      }
      continue;
    }
    if (canonico === itemNorm || canonico.startsWith(`${itemNorm}/`)) {
      return visiveis.some((v) => v.id === item.id);
    }
  }

  // Rotas container com abas (/admin/marketing, /admin/configuracoes)
  if (canonico === "/admin/marketing") return visiveis.some((v) => v.id === "marketing");
  if (canonico === "/admin/configuracoes") return visiveis.some((v) => v.id === "configuracoes");

  return false;
}

/** Formata o número de um badge: <= 0 vira null (esconde), > 99 vira "99+". */
export function formatBadge(valor?: number | null): string | null {
  if (valor == null || !Number.isFinite(valor) || valor <= 0) return null;
  return valor > 99 ? "99+" : String(Math.floor(valor));
}

/** Verifica se a feature flag NEW_SIDEBAR está ativa (padrão: true). */
export function isNewSidebarEnabled(): boolean {
  if (typeof window !== "undefined") {
    try {
      const override = window.localStorage.getItem("NEW_SIDEBAR");
      if (override === "false" || override === "0") return false;
      if (override === "true" || override === "1") return true;
    } catch {
      // ignora bloqueio de storage
    }
  }
  const env = process.env.NEXT_PUBLIC_NEW_SIDEBAR;
  if (env === "false" || env === "0") return false;
  return true;
}
