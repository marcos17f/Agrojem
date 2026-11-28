"use client";

import Image from "next/image";
import { useState } from "react";
import { Icone } from "./Icone";
import type { Icone as TipoIcone } from "@/lib/produtos";

interface Props {
  nome: string;
  marca: string;
  azul: boolean;
  icone: TipoIcone;
  imagem?: string;
  fotos?: { url: string; alt: string }[];
  selo?: string;
  credito?: { autor: string; licenca: string; fonte: string };
}

/** Exibe a capa e, quando o produto tem mais de 1 foto cadastrada no painel, miniaturas clicáveis. */
export function GaleriaProduto({ nome, marca, azul, icone, imagem, fotos, selo, credito }: Props) {
  const lista = fotos && fotos.length > 0 ? fotos : imagem ? [{ url: imagem, alt: `${nome} – ${marca}` }] : [];
  const [indice, setIndice] = useState(0);
  const atual = lista[indice] ?? lista[0];

  return (
    <div className="self-start space-y-3">
      <div className={`relative aspect-[4/3] overflow-hidden rounded-[2rem] ${azul ? "bg-gradient-to-br from-anil to-agua" : "bg-gradient-to-br from-mata to-folha"}`}>
        {atual ? (
          <Image
            src={atual.url}
            alt={atual.alt || `${nome} – ${marca}`}
            fill
            priority
            sizes="(min-width:1024px) 50vw, 100vw"
            className={atual.url.endsWith(".png") ? "object-contain p-10 drop-shadow-[0_24px_30px_rgba(0,0,0,.45)]" : "object-cover"}
          />
        ) : (
          <div className="grid h-full place-items-center"><Icone nome={icone} className="size-40 text-white/85" /></div>
        )}
        {selo && <span className="absolute top-5 left-5 rounded-full bg-broto px-4 py-1.5 text-xs font-extrabold text-mata uppercase">{selo}</span>}
        {credito && indice === 0 && (
          <a href={credito.fonte} target="_blank" rel="noopener" className="absolute right-4 bottom-3 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/80 hover:text-white">
            Foto: {credito.autor} · {credito.licenca}
          </a>
        )}
      </div>

      {lista.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="list" aria-label={`Fotos de ${nome}`}>
          {lista.map((f, i) => (
            <button
              key={`${f.url}-${i}`}
              type="button"
              onClick={() => setIndice(i)}
              aria-label={`Ver foto ${i + 1}: ${f.alt || nome}`}
              aria-current={i === indice ? "true" : undefined}
              className={`relative size-16 shrink-0 overflow-hidden rounded-xl ring-2 transition ${i === indice ? "ring-folha" : "ring-mata/10 opacity-70 hover:opacity-100"}`}
            >
              <Image src={f.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
