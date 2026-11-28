"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Evita montar <Cabecalho>, <Rodape> e um <main> extra por baixo do painel /admin (acessibilidade e HTML válido). */
export function ShellSite({
  cabecalho,
  rodape,
  flutuante,
  children,
}: {
  cabecalho: ReactNode;
  rodape: ReactNode;
  flutuante: ReactNode;
  children: ReactNode;
}) {
  const noPainel = usePathname().startsWith("/admin");
  if (noPainel) return <>{children}</>;
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      {cabecalho}
      <main id="conteudo">{children}</main>
      {rodape}
      {flutuante}
    </>
  );
}
