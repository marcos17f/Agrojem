import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildNav,
  canAccessRoute,
  DEFAULT_TENANT_MODULES,
  findActiveNavItem,
  formatBadge,
  NAV_ITEMS,
  permissionsForRole,
  resolveLegacyRedirect,
} from "./nav.config.ts";

describe("buildNav — configuração pura da sidebar e RBAC", () => {
  it("ADMIN vê 9 itens operacionais/gerenciais + Configurações (10 no total)", () => {
    const nav = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("ADMIN"));
    const principais = nav.filter((i) => i.section !== "footer");
    const rodape = nav.filter((i) => i.section === "footer");

    assert.equal(principais.length, 9);
    assert.equal(rodape.length, 1);
    assert.equal(rodape[0]?.id, "configuracoes");
    assert.equal(nav.length, 10);

    const marketing = nav.find((i) => i.id === "marketing");
    assert.deepEqual(
      marketing?.children?.map((c) => c.label),
      ["Campanhas", "Promoções", "Automações"],
    );

    const produtos = nav.find((i) => i.id === "produtos");
    assert.deepEqual(
      produtos?.children?.map((c) => c.label),
      ["Produtos", "Categorias"],
    );

    const config = nav.find((i) => i.id === "configuracoes");
    assert.deepEqual(
      config?.children?.map((c) => c.label),
      ["Equipe", "WhatsApp", "Loja & Site", "Funil"],
    );
  });

  it("VENDEDOR vê exatamente 5 itens na sidebar", () => {
    const nav = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("VENDEDOR"));
    assert.equal(nav.length, 5);
    assert.deepEqual(
      nav.map((i) => i.id),
      ["inicio", "funil", "agenda", "conversas", "clientes"],
    );
  });

  it("GERENTE vê 8 itens (sem Financeiro e sem Configurações)", () => {
    const nav = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("GERENTE"));
    assert.equal(nav.length, 8);
    assert.equal(nav.some((i) => i.id === "financeiro"), false);
    assert.equal(nav.some((i) => i.id === "configuracoes"), false);
  });

  it("FINANCEIRO vê apenas Início, Financeiro e Relatórios", () => {
    const nav = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("FINANCEIRO"));
    assert.deepEqual(
      nav.map((i) => i.id),
      ["inicio", "financeiro", "relatorios"],
    );
  });

  it("filtra por módulos contratados pelo tenant (multi-tenant)", () => {
    const nav = buildNav(NAV_ITEMS, ["core", "catalogo"], permissionsForRole("ADMIN"));
    assert.deepEqual(
      nav.map((i) => i.id),
      ["inicio", "produtos"],
    );
  });

  it("ajusta a rota pai para a primeira aba permitida quando o usuário vê apenas parte das abas", () => {
    const nav = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("EDITOR"));
    const marketing = nav.find((i) => i.id === "marketing");
    assert.ok(marketing);
    assert.equal(marketing.route, "/admin/marketing/promocoes/");
    assert.deepEqual(
      marketing.children?.map((c) => c.label),
      ["Promoções"],
    );
  });
});

describe("canAccessRoute — guard de rota por perfil e módulo", () => {
  it("permite todas as rotas para ADMIN", () => {
    const perms = permissionsForRole("ADMIN");
    assert.equal(canAccessRoute("/admin/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/marketing/automacoes/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/configuracoes/equipe/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/financeiro/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
  });

  it("permite ao VENDEDOR acessar suas 5 áreas e consultar Produtos (somente leitura), bloqueando edição e demais áreas", () => {
    const perms = permissionsForRole("VENDEDOR");
    assert.equal(canAccessRoute("/admin/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/funil/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/agenda/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/conversas/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/clientes/12/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);
    assert.equal(canAccessRoute("/admin/produtos/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), true);

    // Bloqueados para VENDEDOR:
    assert.equal(canAccessRoute("/admin/produtos/novo/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/produtos/5/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/produtos/categorias/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/marketing/campanhas/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/financeiro/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/relatorios/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
    assert.equal(canAccessRoute("/admin/configuracoes/equipe/", NAV_ITEMS, DEFAULT_TENANT_MODULES, perms), false);
  });

  it("bloqueia acesso quando o módulo não foi contratado pelo tenant", () => {
    const perms = permissionsForRole("ADMIN");
    assert.equal(canAccessRoute("/admin/financeiro/", NAV_ITEMS, ["core", "crm"], perms), false);
  });
});

describe("resolveLegacyRedirect, findActiveNavItem e formatBadge", () => {
  it("mapeia todas as rotas antigas para as novas rotas", () => {
    assert.equal(resolveLegacyRedirect("/admin/mensagens/"), "/admin/conversas/");
    assert.equal(resolveLegacyRedirect("/admin/lembretes/"), "/admin/marketing/automacoes/");
    assert.equal(resolveLegacyRedirect("/admin/promocoes/"), "/admin/marketing/promocoes/");
    assert.equal(resolveLegacyRedirect("/admin/promocoes/nova/"), "/admin/marketing/promocoes/nova/");
    assert.equal(resolveLegacyRedirect("/admin/promocoes/15/"), "/admin/marketing/promocoes/15/");
    assert.equal(resolveLegacyRedirect("/admin/campanhas/"), "/admin/marketing/campanhas/");
    assert.equal(resolveLegacyRedirect("/admin/categorias/"), "/admin/produtos/categorias/");
    assert.equal(resolveLegacyRedirect("/admin/metricas/"), "/admin/relatorios/");
    assert.equal(resolveLegacyRedirect("/admin/usuarios/"), "/admin/configuracoes/equipe/");
    assert.equal(resolveLegacyRedirect("/admin/whatsapp/"), "/admin/configuracoes/whatsapp/");
    assert.equal(resolveLegacyRedirect("/admin/loja/"), "/admin/configuracoes/loja/");
    assert.equal(resolveLegacyRedirect("/admin/configuracoes-funil/"), "/admin/configuracoes/funil/");
    assert.equal(resolveLegacyRedirect("/admin/funil/"), null);
  });

  it("identifica o item ativo corretamente mesmo em sub-rotas e abas", () => {
    const visiveis = buildNav(NAV_ITEMS, DEFAULT_TENANT_MODULES, permissionsForRole("ADMIN"));
    assert.equal(findActiveNavItem("/admin/", visiveis)?.id, "inicio");
    assert.equal(findActiveNavItem("/admin/marketing/promocoes/nova/", visiveis)?.id, "marketing");
    assert.equal(findActiveNavItem("/admin/produtos/categorias/", visiveis)?.id, "produtos");
    assert.equal(findActiveNavItem("/admin/configuracoes/loja/", visiveis)?.id, "configuracoes");
  });

  it("formata badges escondendo 0 e limitando em 99+", () => {
    assert.equal(formatBadge(0), null);
    assert.equal(formatBadge(-1), null);
    assert.equal(formatBadge(undefined), null);
    assert.equal(formatBadge(7), "7");
    assert.equal(formatBadge(99), "99");
    assert.equal(formatBadge(100), "99+");
    assert.equal(formatBadge(450), "99+");
  });
});
