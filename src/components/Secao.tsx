import type { ReactNode } from "react";

export function TituloSecao({ rotulo, titulo, texto, claro = false, centro = false }: { rotulo: string; titulo: ReactNode; texto?: string; claro?: boolean; centro?: boolean }) {
  return (
    <div className={`max-w-3xl space-y-4 ${centro ? "mx-auto text-center" : ""}`}>
      <p className={`rotulo ${claro ? "text-broto" : "text-folha"} ${centro ? "justify-center" : ""}`}>
        <span className="h-px w-8 bg-current" /> {rotulo}
      </p>
      <h2 className={`titulo text-4xl sm:text-5xl lg:text-6xl ${claro ? "text-white" : "text-mata"}`}>{titulo}</h2>
      {texto && <p className={`text-base sm:text-lg ${claro ? "text-white/75" : "text-tinta/70"}`}>{texto}</p>}
    </div>
  );
}

/** Cabeçalho das páginas internas (fundo escuro para o menu transparente ficar legível). */
export function HeroInterno({ rotulo, titulo, texto, children }: { rotulo: string; titulo: ReactNode; texto: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-mata pt-36 pb-20 text-white">
      <div className="pointer-events-none absolute -top-40 -right-40 size-[32rem] rounded-full bg-folha/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-52 -left-32 size-[28rem] rounded-full bg-anil/40 blur-3xl" />
      <div className="container-site relative space-y-6">
        <p className="rotulo animate-subir text-broto"><span className="h-px w-8 bg-current" /> {rotulo}</p>
        <h1 className="titulo animate-subir max-w-4xl text-5xl [animation-delay:80ms] sm:text-7xl">{titulo}</h1>
        <p className="animate-subir max-w-2xl text-lg text-white/75 [animation-delay:160ms]">{texto}</p>
        {children}
      </div>
    </section>
  );
}
