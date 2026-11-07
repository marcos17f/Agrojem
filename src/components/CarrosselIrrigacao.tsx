"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icone } from "./Icone";
import type { Produto } from "@/lib/produtos";

/** Carrossel com scroll-snap nativo; setas e avanço automático (pausa no hover/foco e com "reduzir movimento"). */
export function CarrosselIrrigacao({ itens }: { itens: Pick<Produto, "slug" | "nome" | "resumo" | "imagem">[] }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [pausado, setPausado] = useState(false);

  function mover(dir: 1 | -1) {
    const el = trilho.current;
    if (!el) return;
    const passo = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    const fim = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && fim) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * (passo + 24), behavior: "smooth" });
  }

  useEffect(() => {
    if (pausado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => mover(1), 4000);
    return () => clearInterval(t);
  }, [pausado]);

  return (
    <div onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)} onFocus={() => setPausado(true)} onBlur={() => setPausado(false)}>
      <div ref={trilho} className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:none]" aria-roledescription="carrossel" aria-label="Produtos de irrigação">
        {itens.map((p) => (
          <Link key={p.slug} href={`/produtos/${p.slug}/`} className="group relative aspect-[4/5] w-[78%] shrink-0 snap-start overflow-hidden rounded-[2rem] bg-anil sm:w-[45%] lg:w-[30%]">
            {p.imagem && <Image src={p.imagem} alt="" fill sizes="(min-width:1024px) 30vw, 80vw" className="object-cover transition duration-700 group-hover:scale-105" />}
            <div className="absolute inset-0 bg-gradient-to-t from-anil via-anil/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 space-y-2 p-6 text-white">
              <h3 className="font-display text-3xl leading-none uppercase">{p.nome}</h3>
              <p className="text-sm text-white/80">{p.resumo}</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={() => mover(-1)} className="grid size-12 place-items-center rounded-full bg-anil text-white transition hover:bg-agua" aria-label="Anterior">
          <Icone nome="seta" className="size-5 rotate-180" />
        </button>
        <button type="button" onClick={() => mover(1)} className="grid size-12 place-items-center rounded-full bg-anil text-white transition hover:bg-agua" aria-label="Próximo">
          <Icone nome="seta" className="size-5" />
        </button>
      </div>
    </div>
  );
}
