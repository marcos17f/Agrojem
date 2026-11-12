import Image from "next/image";
import Link from "next/link";
import { CardProduto } from "@/components/CardProduto";
import { Faq } from "@/components/Faq";
import { FormProjeto } from "@/components/FormProjeto";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno, TituloSecao } from "@/components/Secao";
import { categorias, produtos, produtosDaCategoria } from "@/lib/produtos";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { linkSetor } from "@/lib/whatsapp";
import { carregarSite } from "@/lib/loja";

export const metadata = meta({
  titulo: "Irrigação e projetos de irrigação em Bom Jesus (PI)",
  descricao: "Projeto, instalação e assistência de sistemas de irrigação para lavoura, pastagem, gado e gramado no sul do Piauí. Revenda autorizada Senninger, Rain Bird e Tigre.",
  caminho: "/irrigacao/",
  imagem: "/img/aspersores-senninger.webp",
});

const sistemas = [
  { i: "aspersor" as const, t: "Aspersão para lavouras", d: "Aspersores de baixa pressão para grãos, pastagem e pivô." },
  { i: "gota" as const, t: "Gotejamento e microaspersão", d: "Água na raiz para fruticultura e hortaliças, com fertirrigação." },
  { i: "gado" as const, t: "Água para o gado", d: "Redes de distribuição e bebedouros em todos os piquetes." },
  { i: "relogio" as const, t: "Automação", d: "Controladores que ligam e desligam a irrigação sozinhos." },
  { i: "aspersor" as const, t: "Gramados e paisagismo", d: "Rotores escamoteáveis para jardins, campos e condomínios." },
  { i: "bomba" as const, t: "Bombeamento e adução", d: "Motobombas, tubos e conexões dimensionados pelo projeto." },
];

const beneficios = ["Maior produtividade", "Segurança na produção", "Melhor aproveitamento dos fertilizantes", "Produção o ano inteiro", "Valorização da propriedade"];

const perguntas = [
  { p: "Quando vale a pena irrigar?", r: "A eficiência da irrigação depende do momento certo e da quantidade correta de água. Nem sempre irrigar mais significa produzir mais — por isso fazemos o dimensionamento técnico antes de qualquer venda." },
  { p: "Vocês instalam e dão assistência?", r: "Sim. A Multigrãos faz o projeto, a instalação e o acompanhamento técnico do sistema." },
  { p: "Atendem pequenas propriedades?", r: "Sim. Do gramado de casa à lavoura de grãos, cada projeto é feito sob medida para a necessidade do cliente." },
];

export default async function IrrigacaoPage() {
  const { site } = await carregarSite();
  const [itens, todos, cats] = await Promise.all([produtosDaCategoria("irrigacao"), produtos(), categorias()]);
  // Linhas do catálogo de irrigação: categorias com produto da Multigrãos, fora a vitrine "irrigacao" acima, madeira e insumos.
  const projetos = todos.filter((p) => p.categoria === "projetos-de-irrigacao");
  const fora = ["irrigacao", "madeira", "insumos", "projetos-de-irrigacao"];
  const grupos = Object.groupBy(todos.filter((p) => p.divisao === "multigraos" && !fora.includes(p.categoria)), (p) => p.categoria);
  const linhas = Object.keys(cats).filter((c) => grupos[c]).map((c) => [c, grupos[c]] as const);
  return (
    <>
      <HeroInterno rotulo="Multigrãos Irrigação" titulo={<>Sua lavoura não precisa de mais água. <span className="text-sky-300">Precisa de mais eficiência.</span></>} texto="Sistemas de irrigação para lavouras, distribuição de água para gado, projetos, instalação e assistência técnica no sul do Piauí.">
        <div className="flex flex-wrap gap-3 pt-2">
          <a href={projetos.length ? "#projetos" : "#projeto"} className="btn-broto">Ver projetos de irrigação <Icone nome="seta" className="size-4" /></a>
          <a href={linkSetor("irrigacao", site.whatsapp)} target="_blank" rel="noopener" className="btn-claro"><Icone nome="zap" className="size-4" /> Falar no WhatsApp</a>
        </div>
      </HeroInterno>

      <section className="container-site py-24">
        <TituloSecao rotulo="O que fazemos" titulo="Soluções completas de irrigação" texto="Cada propriedade tem necessidades específicas. Nossa equipe desenvolve projetos personalizados para garantir eficiência, economia e máxima produtividade." />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sistemas.map((s) => (
            <div key={s.t} className="group rounded-3xl border border-mata/10 bg-white p-7 transition hover:border-agua/40 hover:shadow-lg">
              <span className="grid size-12 place-items-center rounded-2xl bg-agua/10 text-anil transition group-hover:bg-anil group-hover:text-white"><Icone nome={s.i} /></span>
              <h3 className="mt-5 text-lg font-extrabold">{s.t}</h3>
              <p className="mt-2 text-sm text-tinta/70">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {projetos.length > 0 && (
        <section id="projetos" className="scroll-mt-20 bg-palha/60 py-24">
          <div className="container-site">
            <TituloSecao rotulo="Projetos de irrigação" titulo="Projeto sob medida para a sua área" texto="Lavoura, jardim, campo de futebol ou pista: a gente dimensiona, fornece o material, instala e acompanha." />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projetos.map((p) => <CardProduto key={p.slug} produto={p} />)}
            </div>
            <a href="#projeto" className="btn-escuro mt-10">Pedir um projeto para a minha área <Icone nome="seta" className="size-4" /></a>
          </div>
        </section>
      )}

      <section className="bg-anil py-24 text-white">
        <div className="container-site grid items-center gap-12 lg:grid-cols-2">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden rounded-[2rem]">
            <Image src="/img/aspersores-senninger.webp" alt="Expositor de aspersores Senninger, revenda autorizada Multigrãos Irrigação" fill sizes="(min-width:1024px) 40vw, 90vw" className="object-cover" />
          </div>
          <div>
            <TituloSecao claro rotulo="5 motivos para investir" titulo="Irrigação não é gasto. É produtividade garantida." />
            <ol className="mt-10 space-y-4">
              {beneficios.map((b, i) => (
                <li key={b} className="flex items-center gap-4 border-b border-white/15 pb-4 text-lg font-semibold">
                  <span className="font-display text-3xl text-sky-300">{String(i + 1).padStart(2, "0")}</span> {b}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="container-site py-24">
        <TituloSecao rotulo="Materiais de irrigação" titulo="Qualidade que se vê" texto="Revenda autorizada Senninger e marcas como Rain Bird e Tigre." />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {itens.map((p) => <CardProduto key={p.slug} produto={p} />)}
        </div>
      </section>

      {linhas.length > 0 && (
        <section className="bg-palha/60 py-24">
          <div className="container-site">
            <TituloSecao rotulo="Catálogo de irrigação" titulo="Tudo para montar o seu sistema" texto="Aspersores, gotejamento, tubos, conexões, bombas e automação. Escolha a linha e monte o seu orçamento." />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {linhas.map(([slug, lista = []]) => (
                <Link key={slug} href={`/produtos/?categoria=${slug}`} className="group rounded-3xl bg-white p-6 ring-1 ring-mata/10 transition hover:ring-agua/50 hover:shadow-lg">
                  <span className="grid size-12 place-items-center rounded-2xl bg-agua/10 text-anil transition group-hover:bg-anil group-hover:text-white"><Icone nome={lista[0]?.icone ?? "aspersor"} /></span>
                  <h3 className="mt-5 text-lg font-extrabold">{cats[slug]?.nome ?? slug}</h3>
                  <p className="mt-1 text-sm text-tinta/60">{lista.length} {lista.length === 1 ? "produto" : "produtos"}</p>
                  <p className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-anil">Ver produtos <Icone nome="seta" className="size-4" /></p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="projeto" className="scroll-mt-20 bg-palha py-24">
        <div className="container-site grid gap-12 lg:grid-cols-2">
          <div className="space-y-10">
            <TituloSecao rotulo="Seu projeto começa aqui" titulo="Dimensionamento técnico para a sua área" />
            <Faq perguntas={perguntas} />
          </div>
          <FormProjeto inicial="irrigacao" />
        </div>
      </section>

      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Irrigação", caminho: "/irrigacao/" }])} />
    </>
  );
}
