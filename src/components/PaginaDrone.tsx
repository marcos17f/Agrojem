import Image from "next/image";
import { BotaoAdicionar } from "./BotaoAdicionar";
import { Faq } from "./Faq";
import { Icone } from "./Icone";
import { VideoAuto } from "./VideoAuto";
import { VitrineClara } from "./VitrineClara";
import type { Produto } from "@/lib/produtos";
import { dadosClique, linkProduto } from "@/lib/whatsapp";
import { carregarSite } from "@/lib/loja";

const suporte = [
  { i: "controle" as const, t: "Treinamento completo", d: "Montagem, planejamento de voo, calibração e segurança para o seu operador." },
  { i: "bico" as const, t: "Assistência técnica", d: "Revisão, diagnóstico e manutenção preventiva aqui em Bom Jesus." },
  { i: "bateria" as const, t: "Peças originais", d: "Baterias, hélices, bicos e reposição para o drone não parar na safra." },
  { i: "check" as const, t: "Pós-venda de verdade", d: "A gente acompanha a sua operação depois da compra, safra após safra." },
];

/** Página de produto estilo "vitrine" (fundo escuro, hero de tela cheia, mosaico de destaques) para os drones agrícolas. */
export async function PaginaDrone({ p }: { p: Produto }) {
  const { site } = await carregarSite();
  const fundo = p.heroImagem;
  const ficha = p.vitrine?.ficha;
  const perguntas = p.vitrine?.perguntas;
  const links = [["destaques", "Destaques"], ["especificacoes", "Especificações"], ...(perguntas?.length ? [["perguntas", "Perguntas"]] : []), ["suporte", "Suporte"]];

  return (
    <div className="bg-black text-white">
      {/* ───── HERO ───── */}
      <section className="relative isolate flex min-h-[100svh] items-end justify-center overflow-hidden px-4 pt-24 pb-14 text-center portrait:min-h-0 portrait:flex-col portrait:items-stretch portrait:px-0 portrait:pt-18 portrait:pb-12">
        <div className="absolute inset-0 -z-10 portrait:relative portrait:z-0 portrait:aspect-video portrait:w-full">
          {p.video ? (
            <VideoAuto src={p.video.src} poster={p.video.poster} className="absolute inset-0 size-full object-cover" />
          ) : (
            fundo ? <Image src={fundo} alt={`${p.nome} – ${p.marca}`} fill priority sizes="100vw" className="object-cover object-[65%_center]" />
              : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,var(--color-folha),transparent_60%)] opacity-60" />
          )}
          {/* vídeo/foto à mostra: só escurece o topo (menu) e o rodapé (texto) */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent via-25% to-black/85 portrait:from-transparent portrait:via-transparent portrait:via-60% portrait:to-black" />
        </div>
        <div className="mx-auto max-w-3xl space-y-6 portrait:px-4 portrait:pt-8">
          <h1 className="sr-only">{p.nome} – {p.marca}</h1>
          <p className="mx-auto max-w-xl text-lg text-white/90 drop-shadow sm:text-xl">{p.resumo}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={linkProduto(p.nome, site.whatsapp)} {...dadosClique({ origem: "produto", setor: "drones", produtos: [p.slug] })} target="_blank" rel="noopener" className="btn-zap !px-7 !py-4 text-base"><Icone nome="zap" className="size-5" /> Pedir orçamento</a>
            <a href="#especificacoes" className="btn-claro !px-7 !py-4 text-base">
              Ver especificações <Icone nome="seta" className="size-4" />
            </a>
          </div>
        </div>
      </section>

      {/* ───── BARRA DO MODELO (gruda abaixo do cabeçalho) ───── */}
      <nav aria-label={`Seções do ${p.nome}`} className="sticky top-18 z-40 border-y border-white/10 bg-[#111]/95">
        <div className="container-site flex h-14 items-center justify-between gap-4">
          <p className="font-display text-xl tracking-wide uppercase">{p.nome}</p>
          <div className="flex items-center gap-1 overflow-x-auto text-sm text-white/70 [scrollbar-width:none]">
            {links.map(([id, rotulo]) => (
              <a key={id} href={`#${id}`} className="hidden rounded-full px-3 py-1.5 whitespace-nowrap hover:bg-white/10 hover:text-white sm:block">{rotulo}</a>
            ))}
            <a href={linkProduto(p.nome, site.whatsapp)} {...dadosClique({ origem: "produto", setor: "drones", produtos: [p.slug] })} target="_blank" rel="noopener" className="ml-2 rounded-full bg-broto px-4 py-1.5 font-bold whitespace-nowrap text-mata hover:bg-broto-2">Fale conosco</a>
          </div>
        </div>
      </nav>

      {p.vitrine ? <VitrineClara v={p.vitrine} /> : <>
      {/* ───── DESTAQUES (mosaico) ───── */}
      <section id="destaques" className="container-site scroll-mt-36 py-24">
        <p className="rotulo justify-center text-broto">Destaques</p>
        <h2 className="titulo mx-auto mt-4 max-w-3xl text-center text-5xl sm:text-6xl">Feito para render mais em cada hectare</h2>
        <div className="mt-14 grid auto-rows-[15rem] gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-[#151515] sm:row-span-2">
            {fundo ? <Image src={fundo} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover object-[65%_center] opacity-80" /> : <div className="absolute inset-0 bg-gradient-to-br from-folha/50 to-transparent" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7">
              <p className="text-sm text-white/70">{p.especificacoes?.[0]?.rotulo ?? p.marca}</p>
              <p className="font-display text-6xl text-broto uppercase">{p.especificacoes?.[0]?.valor ?? p.nome}</p>
            </div>
          </div>
          {p.especificacoes?.slice(1).map((e) => (
            <div key={e.rotulo} className="flex flex-col justify-end rounded-[1.75rem] bg-gradient-to-br from-[#1b1b1b] to-[#0d0d0d] p-7 ring-1 ring-white/5">
              <p className="bg-gradient-to-b from-white to-white/40 bg-clip-text font-display text-5xl leading-none text-transparent uppercase xl:text-6xl">{e.valor}</p>
              <p className="mt-2 text-sm text-white/60">{e.rotulo}</p>
            </div>
          ))}
          {p.destaques.map((d) => (
            <div key={d} className="flex flex-col justify-between rounded-[1.75rem] bg-gradient-to-br from-folha/40 to-[#0d0d0d] p-7 ring-1 ring-white/5">
              <span className="grid size-11 place-items-center rounded-2xl bg-broto/20 text-broto"><Icone nome="check" className="size-5" /></span>
              <p className="text-2xl font-extrabold">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── FRASE ───── */}
      <section className="border-t border-white/10 py-24 text-center">
        <div className="container-site max-w-4xl">
          <p className="font-bold text-broto">Por que o {p.nome}</p>
          <h2 className="mt-4 text-4xl leading-tight font-extrabold sm:text-5xl">Operação eficiente, do primeiro voo à colheita.</h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-white/65">{p.descricao}</p>
        </div>
      </section>

      </>}

      {/* ───── ESPECIFICAÇÕES ───── */}
      <section id="especificacoes" className="scroll-mt-36 bg-[#0c0c0c] py-24">
        <div className="container-site max-w-4xl">
          <p className="rotulo text-broto">Especificações</p>
          <h2 className="titulo mt-4 text-5xl">Ficha técnica</h2>
          <dl className="mt-10 divide-y divide-white/10 border-y border-white/10">
            {[{ rotulo: "Fabricante", valor: p.marca }, ...(p.especificacoes ?? [])].map((e) => (
              <div key={e.rotulo} className="grid grid-cols-2 gap-4 py-5">
                <dt className="text-white/60">{e.rotulo}</dt>
                <dd className="font-semibold">{e.valor}</dd>
              </div>
            ))}
          </dl>
          {ficha && (
            <details className="group mt-8 rounded-[1.5rem] bg-[#151515] ring-1 ring-white/5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 font-bold">
                Ficha técnica completa
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-lg transition group-open:rotate-45">+</span>
              </summary>
              <div className="space-y-8 px-6 pb-6">
                {ficha.map((g) => (
                  <div key={g.grupo}>
                    <h3 className="rotulo text-broto">{g.grupo}</h3>
                    <dl className="mt-3 divide-y divide-white/10">
                      {g.itens.map((e) => (
                        <div key={e.rotulo} className="grid grid-cols-2 gap-4 py-3 text-sm">
                          <dt className="text-white/60">{e.rotulo}</dt>
                          <dd className="font-semibold">{e.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </details>
          )}
          <p className="mt-4 text-xs text-white/40">Dados de referência do fabricante. Confirme a configuração com a nossa equipe.</p>
        </div>
      </section>

      {/* ───── PERGUNTAS ───── */}
      {perguntas && perguntas.length > 0 && (
        <section id="perguntas" className="scroll-mt-36 bg-palha py-24 text-tinta">
          <div className="container-site max-w-4xl">
            <p className="rotulo text-folha">Perguntas frequentes</p>
            <h2 className="titulo mt-4 mb-10 text-5xl text-mata">Dúvidas sobre o {p.nome}</h2>
            <Faq perguntas={perguntas} />
          </div>
        </section>
      )}

      {/* ───── SUPORTE AGROJEM ───── */}
      <section id="suporte" className="container-site scroll-mt-36 py-24">
        <p className="rotulo justify-center text-broto">Comprou na Agrojem</p>
        <h2 className="titulo mx-auto mt-4 max-w-3xl text-center text-5xl">Você não fica sozinho no campo</h2>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {suporte.map((s) => (
            <div key={s.t} className="rounded-[1.75rem] bg-[#151515] p-7 ring-1 ring-white/5">
              <span className="grid size-12 place-items-center rounded-2xl bg-broto/15 text-broto"><Icone nome={s.i} /></span>
              <h3 className="mt-6 text-lg font-extrabold">{s.t}</h3>
              <p className="mt-2 text-sm text-white/60">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── CHAMADA FINAL ───── */}
      <section className="relative isolate overflow-hidden py-28 text-center">
        {fundo && <Image src={fundo} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-black" />
        <div className="container-site space-y-6">
          <h2 className="titulo text-5xl sm:text-6xl">Leve o {p.nome} para a sua fazenda</h2>
          <p className="text-white/70">Preço e disponibilidade sob consulta. Respondemos rápido no WhatsApp.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href={linkProduto(p.nome, site.whatsapp)} {...dadosClique({ origem: "produto", setor: "drones", produtos: [p.slug] })} target="_blank" rel="noopener" className="btn-zap !px-7 !py-4 text-base"><Icone nome="zap" className="size-5" /> Consultar preço no WhatsApp</a>
            <BotaoAdicionar slug={p.slug} nome={p.nome} grande />
          </div>
        </div>
      </section>
    </div>
  );
}
