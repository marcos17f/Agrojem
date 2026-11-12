"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icone } from "./Icone";
import { Logo } from "./Logo";
import { useOrcamento } from "./OrcamentoProvider";
import { dadosClique, linkSetor } from "@/lib/whatsapp";
import { useTemPromocao, useWhatsApp } from "./LojaProvider";

const menu = [
  { href: "/drones/", rotulo: "Drones DJI" },
  { href: "/irrigacao/", rotulo: "Irrigação" },
  { href: "/produtos/", rotulo: "Produtos" },
  { href: "/irrigacao/#projetos", rotulo: "Projetos" },
  { href: "/marcas/", rotulo: "Marcas" },
  { href: "/#sobre", rotulo: "A loja" },
  { href: "/contato/", rotulo: "Contato" },
];

export function Cabecalho() {
  const [aberto, setAberto] = useState(false);
  const [rolou, setRolou] = useState(false);
  const { total } = useOrcamento();
  const whatsapp = useWhatsApp();
  // "Promoções" só entra no menu quando há promoção ativa (sem promoção, o cabeçalho fica como sempre foi)
  const itens = useTemPromocao() ? [...menu.slice(0, 4), { href: "/promocoes/", rotulo: "Promoções" }, ...menu.slice(4)] : menu;
  const rota = usePathname();

  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setAberto(false), [rota]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        aberto ? "bg-mata shadow-lg shadow-black/20" : rolou ? "bg-mata/95 shadow-lg shadow-black/20" : "bg-gradient-to-b from-black/50 to-transparent"
      }`}
    >
      <div className="container-site flex h-18 items-center justify-between gap-4 py-3">
        <Link href="/" aria-label="Agrojem & Multigrãos – página inicial">
          <Logo />
        </Link>

        <nav aria-label="Principal" className="hidden items-center lg:flex xl:gap-1">
          {itens.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`rounded-full px-2.5 py-2 text-sm font-semibold whitespace-nowrap transition hover:bg-white/10 xl:px-4 ${
                rota === m.href ? "text-broto" : "text-white/90"
              }`}
            >
              {m.rotulo}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/orcamento/"
            className="relative inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
          >
            <Icone nome="lista" className="size-4" />
            <span className="hidden sm:inline">Orçamento</span>
            {total > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-broto text-[11px] font-extrabold text-mata">
                {total}
              </span>
            )}
          </Link>
          <a href={linkSetor("geral", whatsapp)} {...dadosClique({ origem: "cabecalho", setor: "geral" })} target="_blank" rel="noopener" className="btn-zap hidden !py-2.5 md:inline-flex">
            <Icone nome="zap" className="size-4" /> WhatsApp
          </a>
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            className="grid size-11 place-items-center rounded-full text-white hover:bg-white/10 lg:hidden"
            aria-expanded={aberto}
            aria-controls="menu-mobile"
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          >
            <Icone nome={aberto ? "fechar" : "menu"} />
          </button>
        </div>
      </div>

      {aberto && (
        <nav id="menu-mobile" aria-label="Menu mobile" className="container-site flex flex-col gap-1 pb-6 lg:hidden">
          {itens.map((m) => (
            <Link key={m.href} href={m.href} className="rounded-xl px-4 py-3 text-lg font-semibold text-white hover:bg-white/10">
              {m.rotulo}
            </Link>
          ))}
          <a href={linkSetor("geral", whatsapp)} {...dadosClique({ origem: "cabecalho", setor: "geral" })} target="_blank" rel="noopener" className="btn-zap mt-3">
            <Icone nome="zap" className="size-5" /> Falar no WhatsApp
          </a>
        </nav>
      )}
    </header>
  );
}
