import Image from "next/image";
import type { Midia, Vitrine } from "@/lib/produtos";

/** Foto ou vídeo (toca sozinho, sem som, em loop; com "reduzir movimento" mostra o poster). */
function MidiaVitrine({ m, sizes }: { m: Midia; sizes: string }) {
  if ("video" in m) {
    return (
      <>
        <video src={m.video} poster={m.poster} autoPlay muted loop playsInline aria-hidden="true" className="absolute inset-0 size-full object-cover motion-reduce:hidden" />
        <Image src={m.poster} alt="" fill sizes={sizes} className="hidden object-cover motion-reduce:block" />
      </>
    );
  }
  return <Image src={m.imagem} alt={m.alt} fill sizes={sizes} className="object-cover" />;
}

/** Miolo da página de produto no modelo das páginas da DJI: fundo claro, mosaico de cartões, faixa e blocos alternados. */
export function VitrineClara({ v }: { v: Vitrine }) {
  return (
    <div className="bg-white text-tinta">
      {/* ───── APRESENTAÇÃO + MOSAICO ───── */}
      <section id="destaques" className="container-site scroll-mt-36 py-20 sm:py-24">
        <p className="mx-auto max-w-3xl text-center text-lg leading-relaxed text-tinta/80">{v.intro}</p>
        <div className="mt-14 grid gap-4 md:grid-cols-12">
          {v.cartoes.map((c) => (
            <figure key={c.titulo} className={`relative isolate aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-mata md:aspect-auto md:h-[30rem] ${c.largo ? "md:col-span-7" : "md:col-span-5"}`}>
              <MidiaVitrine m={c.midia} sizes={c.largo ? "(min-width:768px) 58vw, 100vw" : "(min-width:768px) 42vw, 100vw"} />
              <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent via-40% to-transparent" />
              <figcaption className="absolute inset-x-0 top-0 p-7 text-center text-white">
                <p className="text-2xl leading-tight font-extrabold sm:text-3xl">{c.titulo}</p>
                {c.subtitulo && <p className="mt-1 text-lg text-white/85 sm:text-xl">{c.subtitulo}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ───── FAIXA DE TELA CHEIA ───── */}
      {v.faixa && (
        <section className="relative isolate flex min-h-[80svh] items-start justify-center overflow-hidden pt-24 text-center text-white">
          <Image src={v.faixa.imagem} alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/10 via-45% to-white" />
          <div className="container-site">
            <p className="font-bold text-white/85">{v.faixa.rotulo}</p>
            <h2 className="mt-3 text-4xl leading-tight font-extrabold sm:text-6xl">{v.faixa.titulo}</h2>
          </div>
        </section>
      )}

      {/* ───── BLOCOS ALTERNADOS (texto + mídia) ───── */}
      <section className="container-site space-y-20 py-20 sm:space-y-28 sm:py-28">
        {v.blocos.map((b, i) => (
          <div key={b.titulo} className="grid items-center gap-10 md:grid-cols-12">
            <div className={`space-y-4 md:col-span-5 ${i % 2 ? "md:order-2 md:col-start-8" : ""}`}>
              <h2 className="text-3xl leading-tight font-extrabold text-mata sm:text-4xl">{b.titulo}</h2>
              <p className="text-lg text-tinta/70">{b.texto}</p>
            </div>
            <div className={`relative aspect-[3/2] overflow-hidden rounded-[1.5rem] bg-mata md:col-span-7 ${i % 2 ? "md:order-1 md:col-start-1" : ""}`}>
              <MidiaVitrine m={b.midia} sizes="(min-width:768px) 58vw, 100vw" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
