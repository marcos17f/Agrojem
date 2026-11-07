"use client";

import { useEffect, useRef } from "react";

/**
 * Vídeo mudo em loop que só baixa e toca quando aparece na tela (e pausa ao sair).
 * Evita baixar MBs de vídeo fora da tela e vários vídeos decodificando ao mesmo tempo.
 * Com "reduzir movimento" fica parado no poster.
 */
export function VideoAuto({ src, poster, className, rotulo }: { src: string; poster: string; className?: string; rotulo?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) v.play().catch(() => {}); // autoplay bloqueado: fica o poster
        else v.pause();
      },
      { rootMargin: "200px" },
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden={rotulo ? undefined : true}
      aria-label={rotulo}
      className={className}
    />
  );
}
