"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icone } from "./Icone";

export type SlideHero = {
  nome: string;
  midia: { tipo: "video"; src: string; poster: string } | { tipo: "imagem"; src: string; alt: string };
  /** Fundo claro (vídeo de estúdio branco): texto escuro. */
  claro?: boolean;
  conteudo: ReactNode;
};

const TEMPO = 7000;

/** Carrossel do topo: troca com fade, só o vídeo do slide ativo toca; pausa no hover/foco e com "reduzir movimento". */
export function HeroCarrossel({ slides }: { slides: SlideHero[] }) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [semMovimento, setSemMovimento] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => setSemMovimento(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);

  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === atual && !semMovimento) {
        v.currentTime = 0;
        v.play().catch(() => {}); // autoplay bloqueado: fica o poster
      } else v.pause();
    });
  }, [atual, semMovimento]);

  useEffect(() => {
    if (pausado || semMovimento) return;
    const t = setTimeout(() => setAtual((a) => (a + 1) % slides.length), TEMPO);
    return () => clearTimeout(t);
  }, [atual, pausado, semMovimento, slides.length]);

  const ir = (i: number) => setAtual((i + slides.length) % slides.length);
  const claro = slides[atual]?.claro;

  return (
    <section
      className="relative isolate min-h-[100svh] overflow-hidden bg-mata"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.nome}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} de ${slides.length}: ${s.nome}`}
          aria-hidden={i !== atual}
          inert={i !== atual}
          className={`absolute inset-0 flex items-end pt-32 pb-28 transition-opacity duration-700 sm:pb-32 ${i === atual ? "z-10 opacity-100" : "opacity-0"} ${s.claro ? "bg-white text-mata" : "text-white"}`}
        >
          {s.midia.tipo === "video" ? (
            <video
              ref={(el) => { videos.current[i] = el; }}
              src={s.midia.src}
              poster={s.midia.poster}
              muted
              loop
              playsInline
              preload={i === 0 ? "auto" : "metadata"}
              aria-hidden="true"
              className={`absolute -z-10 ${s.claro ? "inset-x-0 top-20 h-[42%] w-full object-contain md:inset-y-0 md:top-0 md:right-0 md:left-auto md:h-full md:w-[50%]" : "inset-0 size-full object-cover"}`}
            />
          ) : (
            <Image src={s.midia.src} alt={s.midia.alt} fill priority={i === 0} sizes="100vw" className="-z-10 object-cover object-[65%_center]" />
          )}
          {s.claro ? (
            <div className="absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-black/45 to-transparent" />
          ) : (
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-mata/90 via-mata/55 to-mata/20 sm:bg-gradient-to-r sm:from-mata/85 sm:via-mata/35 sm:to-transparent" />
          )}
          <div className="container-site w-full">{s.conteudo}</div>
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-6 z-20">
        <div className="container-site flex items-center justify-between gap-4">
          <div className="flex gap-2">
            {slides.map((s, i) => (
              <button
                key={s.nome}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ir para ${s.nome}`}
                aria-current={i === atual}
                className={`h-1.5 rounded-full transition-all ${i === atual ? "w-10" : "w-5"} ${claro ? (i === atual ? "bg-mata" : "bg-mata/30") : i === atual ? "bg-broto" : "bg-white/40"}`}
              />
            ))}
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => ir(atual - 1)} aria-label="Slide anterior" className={`grid size-11 place-items-center rounded-full border transition ${claro ? "border-mata/25 text-mata hover:bg-mata/10" : "border-white/30 text-white hover:bg-white/15"}`}>
              <Icone nome="seta" className="size-4 rotate-180" />
            </button>
            <button type="button" onClick={() => ir(atual + 1)} aria-label="Próximo slide" className={`grid size-11 place-items-center rounded-full border transition ${claro ? "border-mata/25 text-mata hover:bg-mata/10" : "border-white/30 text-white hover:bg-white/15"}`}>
              <Icone nome="seta" className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
