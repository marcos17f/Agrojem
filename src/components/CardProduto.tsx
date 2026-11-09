import Image from "next/image";
import Link from "next/link";
import { BotaoAdicionar } from "./BotaoAdicionar";
import { Icone } from "./Icone";
import type { Produto } from "@/lib/produtos";

export function CardProduto({ produto: p }: { produto: Produto }) {
  const azul = p.divisao === "multigraos";
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-mata/10 bg-white text-tinta transition hover:-translate-y-1 hover:shadow-xl hover:shadow-mata/10">
      <Link href={`/produtos/${p.slug}/`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden="true">
        {p.imagem?.endsWith(".png") ? (
          // .png = foto oficial recortada (fundo transparente): vitrine escura, produto inteiro
          <div className={`h-full ${azul ? "bg-[radial-gradient(circle_at_50%_40%,var(--color-agua),var(--color-anil))]" : "bg-[radial-gradient(circle_at_50%_40%,var(--color-folha),var(--color-mata))]"}`}>
            <Image src={p.imagem} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-contain p-6 drop-shadow-[0_18px_24px_rgba(0,0,0,.45)] transition duration-500 group-hover:scale-105" />
          </div>
        ) : p.imagem ? (
          <Image src={p.imagem} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className={`grid h-full place-items-center ${azul ? "bg-gradient-to-br from-anil to-agua" : "bg-gradient-to-br from-mata to-folha"}`}>
            <Icone nome={p.icone} className="size-20 text-white/90" />
          </div>
        )}
        {p.selo && (
          <span className="absolute top-3 left-3 rounded-full bg-broto px-3 py-1 text-[11px] font-extrabold tracking-wide text-mata uppercase">{p.selo}</span>
        )}
        {p.promocao && (
          <span className="absolute top-3 right-3 rounded-full bg-zap px-3 py-1 text-[11px] font-extrabold tracking-wide text-white uppercase" title={p.promocao}>Promoção</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className={`rotulo !text-[10px] ${azul ? "text-anil" : "text-folha"}`}>
          {p.categoriaNome ?? p.categoria} · {p.marca}
        </p>
        <h3 className="text-lg leading-tight font-extrabold">
          <Link href={`/produtos/${p.slug}/`} className="hover:text-folha">{p.nome}</Link>
        </h3>
        <p className="flex-1 text-sm text-tinta/70">{p.resumo}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <BotaoAdicionar slug={p.slug} nome={p.nome} />
          <Link href={`/produtos/${p.slug}/`} className="inline-flex items-center gap-1 px-2 text-xs font-bold text-folha hover:underline">
            Detalhes <Icone nome="seta" className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
