"use client";

import { useEffect } from "react";
import { registrarClique } from "@/lib/metricas";
import { setorDoLink, type OrigemClique, type Setor } from "@/lib/whatsapp";

const ORIGENS = new Set<string>(["botao_flutuante", "produto", "orcamento", "form_projeto", "promocao", "cabecalho", "pagina"]);
const SETORES = new Set<string>(["drones", "irrigacao", "geral"]);

/**
 * Um ouvinte só, no documento, para todo link wa.me do site: lê os atributos data-origem/data-setor/data-produtos
 * (ver dadosClique). Assim os componentes de servidor não precisaram virar client só por causa de um onClick.
 * Link sem marcação conta como origem "pagina". Paralelo Angular: um HostListener global.
 */
export function RastreioWhatsApp() {
  useEffect(() => {
    function aoClicar(e: MouseEvent) {
      if (window.location.pathname.startsWith("/admin")) return; // cliques internos da equipe não são leads do site
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="https://wa.me/"]') : null;
      if (!link) return;
      const { origem, setor, produtos } = link.dataset;
      registrarClique({
        origem: (origem && ORIGENS.has(origem) ? origem : "pagina") as OrigemClique,
        setor: setor && SETORES.has(setor) ? (setor as Setor) : setorDoLink(link.href),
        produtos: produtos ? produtos.split(",") : undefined,
      });
    }
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, []);
  return null;
}
