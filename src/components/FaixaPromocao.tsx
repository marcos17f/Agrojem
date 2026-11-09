import Link from "next/link";
import { Icone } from "./Icone";
import { diaMes, promocoesAtivas } from "@/lib/promocoes";

/** Faixa da home com a promoção que vence primeiro. Sem promoção ativa não renderiza nada (a home fica como era). */
export async function FaixaPromocao() {
  const promocoes = await promocoesAtivas();
  const p = promocoes[0];
  if (!p) return null;
  return (
    <section aria-label="Promoção" className="bg-broto text-mata">
      <div className="container-site flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="rotulo">Promoção</span>
          <strong className="font-display text-2xl uppercase">{p.titulo}</strong>
          <span className="text-sm font-semibold">
            {p.condicao} · válida até {diaMes(p.fim)}
            {promocoes.length > 1 && ` · +${promocoes.length - 1} ${promocoes.length === 2 ? "oferta" : "ofertas"}`}
          </span>
        </p>
        <Link href="/promocoes/" className="btn-escuro shrink-0 !py-2.5">
          Ver promoções <Icone nome="seta" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
