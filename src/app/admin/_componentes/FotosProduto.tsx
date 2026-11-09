"use client";

import Image from "next/image";
import type { Foto } from "../_lib/tipos";
import { EnvioFoto } from "./EnvioFoto";

/** Até 6 fotos com ordem (a 1ª é a capa no site) e texto alternativo (leitor de tela e Google). */
export function FotosProduto({ fotos, mudar, erros, nomeProduto }: { fotos: Foto[]; mudar: (f: Foto[]) => void; erros: Record<string, string>; nomeProduto: string }) {
  const mover = (i: number, d: -1 | 1) => {
    const novas = [...fotos];
    const [f] = novas.splice(i, 1);
    if (f) novas.splice(i + d, 0, f);
    mudar(novas);
  };

  return (
    <div className="space-y-3">
      {fotos.length === 0 && <p className="text-sm text-tinta/60">Sem foto, o site mostra o ícone do produto.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {fotos.map((f, i) => (
          <li key={f.url} className="flex gap-3 rounded-2xl bg-areia p-3">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-white">
              <Image src={f.url} alt="" fill sizes="96px" className="object-cover" />
              {i === 0 && <span className="absolute top-1 left-1 rounded-full bg-broto px-2 py-0.5 text-[10px] font-extrabold text-mata">CAPA</span>}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <input value={f.alt} onChange={(e) => mudar(fotos.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                className="campo !py-2" placeholder="Descreva a foto (ex.: drone pulverizando soja)" aria-label={`Texto alternativo da foto ${i + 1}`} />
              {erros[`fotos.${i}.alt`] && <p className="text-xs font-semibold text-red-700">{erros[`fotos.${i}.alt`]}</p>}
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button type="button" className="rounded-full bg-white px-2.5 py-1 font-bold disabled:opacity-40" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Mover para antes">↑</button>
                <button type="button" className="rounded-full bg-white px-2.5 py-1 font-bold disabled:opacity-40" disabled={i === fotos.length - 1} onClick={() => mover(i, 1)} aria-label="Mover para depois">↓</button>
                <button type="button" className="rounded-full bg-white px-2.5 py-1 font-bold text-red-700" onClick={() => mudar(fotos.filter((_, j) => j !== i))}>Remover</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <EnvioFoto desativado={fotos.length >= 6} rotulo={fotos.length >= 6 ? "Limite de 6 fotos" : "+ Adicionar foto"}
          aoEnviar={(url) => mudar([...fotos, { url, alt: nomeProduto }])} />
        <span className="text-xs text-tinta/55">JPG, PNG ou WebP até 8 MB. Convertemos para WebP automaticamente.</span>
      </div>
      {erros.fotos && <p className="text-xs font-semibold text-red-700">{erros.fotos}</p>}
    </div>
  );
}
