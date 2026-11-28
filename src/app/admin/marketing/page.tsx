"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePainel } from "../_componentes/Painel";
import { buildNav, DEFAULT_TENANT_MODULES, NAV_ITEMS, permissionsForRole, type ModuleKey } from "../_lib/nav.config";

export default function MarketingIndex() {
  const router = useRouter();
  const { sessao } = usePainel();

  useEffect(() => {
    if (!sessao) return;
    const modulos = (sessao.modulos as ModuleKey[] | undefined) ?? DEFAULT_TENANT_MODULES;
    const perms = sessao.permissoes ?? permissionsForRole(sessao.perfil);
    const marketing = buildNav(NAV_ITEMS, modulos, perms).find((i) => i.id === "marketing");
    router.replace(marketing?.route ?? "/admin/");
  }, [sessao, router]);

  return <p className="text-tinta/60">Carregando…</p>;
}
