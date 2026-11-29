import Image from "next/image";
import Link from "next/link";
import { CardProduto } from "@/components/CardProduto";
import { CarrosselIrrigacao } from "@/components/CarrosselIrrigacao";
import { DronesEmAcao } from "@/components/DronesEmAcao";
import { FaixaPromocao } from "@/components/FaixaPromocao";
import { HeroCarrossel } from "@/components/HeroCarrossel";
import { VideoAuto } from "@/components/VideoAuto";
import { Faq } from "@/components/Faq";
import { FormProjeto } from "@/components/FormProjeto";
import { Icone } from "@/components/Icone";
import { TituloSecao } from "@/components/Secao";
import { produtosDaCategoria } from "@/lib/produtos";
import { carregarSite } from "@/lib/loja";
import { linkSetor } from "@/lib/whatsapp";

const marcas = ["DJI Agriculture", "Senninger", "Rain Bird", "Tigre", "Sakata", "União Madeiras"];

const diferenciais = [
  { t: "Equipe especializada", d: "Gente que vive o campo e entende de drone e de irrigação." },
  { t: "Equipamentos originais", d: "Revenda autorizada DJI Agriculture e Senninger." },
  { t: "Treinamento completo", d: "Você sai operando o drone com segurança." },
  { t: "Suporte técnico", d: "Assistência e peças de reposição aqui em Bom Jesus." },
  { t: "Pós-venda de verdade", d: "A gente acompanha a sua safra, não só a venda." },
];

const passos = [
  { n: "01", t: "Diagnóstico", d: "Entendemos sua área, cultura, fonte de água e objetivo." },
  { n: "02", t: "Projeto", d: "Dimensionamento técnico do sistema ou do drone ideal." },
  { n: "03", t: "Instalação e treinamento", d: "Montamos no campo e treinamos sua equipe." },
  { n: "04", t: "Assistência", d: "Manutenção, peças e suporte safra após safra." },
];

const perguntas = [
  { p: "A Agrojem e a Multigrãos são a mesma loja?", r: "Sim. A Agrojem Gurguéia Vale (insumos e drones) e a Multigrãos Irrigação funcionam juntas, no mesmo endereço em Bom Jesus (PI). Você resolve drone, irrigação e insumos num atendimento só." },
  { p: "Os drones DJI Agras são originais?", r: "Sim. Somos revenda autorizada DJI Agriculture, com equipamentos originais, treinamento e pós-venda." },
  { p: "Vocês fazem o projeto de irrigação?", r: "Fazemos o projeto, a instalação e a assistência técnica. Cada propriedade tem necessidades específicas, por isso dimensionamos o sistema para a sua área e a sua fonte de água." },
  { p: "Vendem peças e fazem manutenção de drone?", r: "Sim. Trabalhamos com baterias, carregadores, hélices, bicos e demais peças da linha Agras, além de suporte técnico." },
  { p: "Como peço um orçamento?", r: "Adicione os produtos ao orçamento aqui no site e envie a lista pelo WhatsApp, ou preencha o formulário de projeto. Nossa equipe responde com valores e condições." },
];

export default async function Home() {
  const { site, enderecoCompleto, mapaLinkUrl } = await carregarSite();
  const drones = await produtosDaCategoria("drones");
  const irrigacao = (await produtosDaCategoria("irrigacao")).map(({ slug, nome, resumo, imagem }) => ({ slug, nome, resumo, imagem }));

  return (
    <>
      <h1 className="sr-only">Agrojem &amp; Multigrãos — Drones Agrícolas DJI e Irrigação em Bom Jesus (PI)</h1>
      {/* ───────── HERO (carrossel) ───────── */}
      <HeroCarrossel
        slides={[
          {
            nome: "DJI Agras T55",
            midia: { tipo: "imagem", src: "/img/hero-agras-t55.webp", alt: "Drone agrícola DJI Agras T55" },
            conteudo: (
              <SlideDrone whatsapp={site.whatsapp} rotulo="Lançamento DJI Agriculture" titulo="DJI Agras T55" texto="A nova geração Agras chegou à Agrojem: pulverização e espalhamento, com treinamento e pós-venda aqui em Bom Jesus." href="/produtos/dji-agras-t55/" />
            ),
          },
          {
            nome: "Treinamento e pós-venda",
            invertido: true,
            midia: { tipo: "imagem", src: "/img/t55-operador.webp", alt: "Operador pilotando um drone agrícola DJI Agras T55 no campo" },
            conteudo: (
              <SlideDrone whatsapp={site.whatsapp} rotulo="Treinamento e pós-venda" titulo="Quem opera, aprova" texto="A Agrojem treina a sua equipe para voar o Agras com segurança e acompanha você depois da compra, aqui em Bom Jesus." href="/produtos/dji-agras-t55/" />
            ),
          },
          {
            nome: "DJI Agras T100",
            midia: { tipo: "imagem", src: "/img/hero-agras-t100.webp", alt: "Drone agrícola DJI Agras T100" },
            conteudo: (
              <SlideDrone whatsapp={site.whatsapp} rotulo="Topo de linha" titulo="DJI Agras T100" texto="O maior Agras da DJI: pulveriza, espalha e transporta carga para quem precisa cobrir muitos hectares por dia." href="/produtos/dji-agras-t100/" />
            ),
          },
          {
            nome: "DJI Agras T70P",
            midia: { tipo: "imagem", src: "/img/hero-agras-t70p.webp", alt: "Drone agrícola DJI Agras T70P" },
            conteudo: (
              <SlideDrone whatsapp={site.whatsapp} rotulo="Custo-benefício" titulo="DJI Agras T70P" texto="Capacidade de gente grande num corpo mais prático: o equilíbrio certo para médias e grandes propriedades." href="/produtos/dji-agras-t70p/" />
            ),
          },
          {
            nome: "DJI Agras T25",
            midia: { tipo: "imagem", src: "/img/hero-agras-t25.webp", alt: "Drone agrícola DJI Agras T25" },
            conteudo: (
              <SlideDrone whatsapp={site.whatsapp} rotulo="Linha compacta" titulo="DJI Agras T25" texto="Dobrável e leve: uma pessoa monta, transporta e opera. Ideal para áreas menores e talhões recortados." href="/produtos/dji-agras-t25p/" />
            ),
          },
          {
            nome: "Agrojem e Multigrãos",
            midia: { tipo: "imagem", src: "/img/hero-marca-campo.webp", alt: "Drone agrícola DJI Agras pulverizando lavoura ao pé da serra" },
            conteudo: (
    <div className="grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-7">
        <p className="rotulo animate-subir text-broto">
          <Icone nome="pin" className="size-4" /> Bom Jesus · Sul do Piauí
        </p>
        <p className="titulo animate-subir text-6xl [animation-delay:80ms] sm:text-7xl lg:text-8xl">
          Do projeto de irrigação <span className="text-broto">ao drone</span> no campo
        </p>
        <p className="animate-subir max-w-xl text-lg text-white/80 [animation-delay:160ms]">
          Drones agrícolas DJI Agras, peças e assistência, materiais e projetos de irrigação, insumos e eucalipto tratado.
          Duas marcas, uma loja só.
        </p>
        <div className="animate-subir flex flex-wrap gap-3 [animation-delay:240ms]">
          <a href={linkSetor("geral", site.whatsapp)} target="_blank" rel="noopener" className="btn-zap !px-7 !py-4 text-base">
            <Icone nome="zap" className="size-5" /> Falar com especialista
          </a>
          <Link href="/produtos/" className="btn-claro !px-7 !py-4 text-base">
            Ver produtos <Icone nome="seta" className="size-4" />
          </Link>
        </div>
      </div>
      <div className="animate-subir hidden grid-cols-2 gap-3 [animation-delay:320ms] sm:grid">
        <Link href="/drones/" className="group rounded-3xl border border-white/15 bg-white/10 p-5 transition hover:bg-white/20">
          <Icone nome="drone" className="size-8 text-broto" />
          <p className="mt-4 font-display text-2xl uppercase">Agrojem Drones</p>
          <p className="text-sm text-white/70">Linha DJI Agras</p>
        </Link>
        <Link href="/irrigacao/" className="group rounded-3xl border border-white/15 bg-anil/40 p-5 transition hover:bg-anil/60">
          <Icone nome="gota" className="size-8 text-sky-300" />
          <p className="mt-4 font-display text-2xl uppercase">Multigrãos</p>
          <p className="text-sm text-white/70">Irrigação completa</p>
        </Link>
      </div>
    </div>
            ),
          },
        ]}
      />

      {/* faixa só aparece com promoção ativa */}
      <FaixaPromocao />

      {/* ───────── MARCAS ───────── */}
      <section aria-label="Marcas que trabalhamos" className="overflow-hidden border-b border-mata/10 bg-white py-6">
        <div className="flex w-max animate-rolar gap-14 pr-14 motion-reduce:animate-none">
          {[...marcas, ...marcas, ...marcas].map((m, i) => (
            <span key={i} className="font-display text-2xl whitespace-nowrap text-mata/35 uppercase">{m}</span>
          ))}
        </div>      </section>

      {/* ───────── DUAS DIVISÕES ───────── */}
      <section className="container-site py-24">
        <TituloSecao rotulo="Uma loja, duas especialidades" titulo={<>Tudo que o seu campo precisa <span className="text-folha">num endereço só</span></>} texto="A Agrojem cuida dos drones e insumos. A Multigrãos cuida da água. Juntas, acompanham o produtor do planejamento da safra à colheita." />
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Link href="/drones/" className="group relative min-h-[28rem] overflow-hidden rounded-[2rem] bg-mata p-8 text-white sm:p-10">
            <Image src="/img/drone-dji-agras.webp" alt="Drone agrícola DJI Agras" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover opacity-45 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-mata via-mata/70 to-transparent" />
            <div className="relative flex h-full flex-col justify-end gap-4">
              <p className="rotulo text-broto">Agrojem Drones</p>
              <h3 className="titulo text-5xl">Drones agrícolas DJI</h3>
              <p className="max-w-md text-white/80">Venda, peças, treinamento e assistência da linha Agras T25P, T70P e T100.</p>
              <span className="btn-broto w-fit">Conhecer a linha <Icone nome="seta" className="size-4" /></span>
            </div>
          </Link>
          <Link href="/irrigacao/" className="group relative min-h-[28rem] overflow-hidden rounded-[2rem] bg-anil p-8 text-white sm:p-10">
            <Image src="/img/aspersores-senninger.webp" alt="Aspersores Senninger na loja Multigrãos Irrigação" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover opacity-40 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-anil via-anil/70 to-transparent" />
            <div className="relative flex h-full flex-col justify-end gap-4">
              <p className="rotulo text-sky-300">Multigrãos Irrigação</p>
              <h3 className="titulo text-5xl">Irrigação do projeto à assistência</h3>
              <p className="max-w-md text-white/80">Lavouras, distribuição de água para gado, gramados e automação. Revenda autorizada Senninger.</p>
              <span className="btn w-fit bg-white text-anil hover:bg-sky-100">Solicitar projeto <Icone nome="seta" className="size-4" /></span>
            </div>
          </Link>
        </div>
      </section>

      {/* ───────── DRONES ───────── */}
      <section className="relative isolate overflow-hidden bg-mata py-24 text-white">
        <div className="pointer-events-none absolute -top-40 right-0 -z-10 size-[40rem] rounded-full bg-folha/30 blur-3xl" />
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao claro rotulo="Linha DJI Agras" titulo="Tecnologia DJI para quem produz mais" />
            <Link href="/drones/" className="btn-claro">Comparar modelos <Icone nome="seta" className="size-4" /></Link>
          </div>
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
            <DronesEmAcao />
            <figure className="flex h-full flex-col overflow-hidden rounded-[2rem] bg-white/5 ring-1 ring-white/10">
              <div className="relative min-h-56 flex-1">
                <Image src="/img/agras-t50-em-voo.webp" alt="Drone agrícola DJI Agras em voo" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              </div>
              <ul className="grid gap-2 p-5">
                {[["Até 40 L/min", "de vazão na pulverização (T70P e T100)"], ["Sem amassar", "nenhum rodado passa por cima da lavoura"], ["Rota automática", "faixa a faixa, sem sobreposição nem falha"]].map(([t, d]) => (
                  <li key={t} className="flex items-baseline gap-3"><span className="font-display text-2xl whitespace-nowrap text-broto uppercase">{t}</span><span className="text-sm text-white/75">{d}</span></li>
                ))}
              </ul>
            </figure>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {drones.map((p) => <CardProduto key={p.slug} produto={p} />)}
          </div>
        </div>
      </section>

      {/* ───────── DIFERENCIAIS ───────── */}
      <section className="relative overflow-hidden bg-mata py-24 text-white">
        <div className="pointer-events-none absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-folha/30 blur-3xl" />
        <div className="container-site relative">
          <TituloSecao claro centro rotulo="Por que escolher a gente" titulo="Mais que vender, entregamos solução" />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {diferenciais.map((d, i) => (
              <div key={d.t} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <p className="font-display text-5xl text-broto">{i + 1}</p>
                <h3 className="mt-4 font-extrabold">{d.t}</h3>
                <p className="mt-2 text-sm text-white/65">{d.d}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-8 lg:grid-cols-4">
            {passos.map((p) => (
              <div key={p.n} className="border-t-2 border-broto pt-5">
                <p className="text-sm font-bold text-broto">{p.n}</p>
                <h3 className="mt-2 font-display text-3xl uppercase">{p.t}</h3>
                <p className="mt-2 text-sm text-white/65">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── IRRIGAÇÃO ───────── */}
      <section className="container-site py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <TituloSecao rotulo="Multigrãos Irrigação" titulo={<>Irrigação não é gasto. <span className="text-anil">É produtividade garantida.</span></>} />
          <Link href="/produtos/" className="btn-escuro">Ver catálogo completo <Icone nome="seta" className="size-4" /></Link>
        </div>
        <div className="mt-12">
          <CarrosselIrrigacao itens={irrigacao} />
        </div>
      </section>

      {/* ───────── A LOJA ───────── */}
      <section id="sobre" className="scroll-mt-20 bg-white py-24">
        <div className="container-site grid items-center gap-12 lg:grid-cols-2">
          <div className="relative pb-16 sm:pb-20">
            <VideoAuto src="/video/agras-t55.mp4" poster="/video/agras-t55-poster.webp" rotulo="Operador montando e pilotando o drone DJI Agras T55 no campo" className="aspect-video w-full rounded-[2rem] bg-mata object-cover" />
            <div className="absolute right-4 bottom-0 aspect-[4/3] w-1/2 overflow-hidden rounded-3xl border-4 border-white shadow-xl sm:right-8">
              <Image src="/img/loja-agrojem-multigraos-bom-jesus.webp" alt="Fachada da loja Agrojem e Multigrãos Irrigação na Av. Ademar Diógenes, Bom Jesus (PI)" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
            </div>
          </div>
          <div className="space-y-6">
            <TituloSecao rotulo="Venha nos visitar" titulo={<>Mais que uma loja, <span className="text-folha">uma base forte para o agro</span></>} texto="Insumos agrícolas, materiais de irrigação e drones de pulverização no mesmo balcão, com estacionamento e equipe técnica para atender você." />
            <ul className="space-y-3 text-sm">
              <li className="flex gap-3"><Icone nome="pin" className="size-5 shrink-0 text-folha" /> {enderecoCompleto}</li>
              {site.horario.map((h) => (
                <li key={h.dias} className="flex gap-3"><Icone nome="relogio" className="size-5 shrink-0 text-folha" /> {h.dias}: {h.horas}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              <a href={mapaLinkUrl} target="_blank" rel="noopener" className="btn-escuro">Como chegar</a>
              <a href={linkSetor("geral", site.whatsapp)} target="_blank" rel="noopener" className="btn-zap"><Icone nome="zap" className="size-4" /> WhatsApp</a>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── PROJETO ───────── */}
      <section id="projeto" className="scroll-mt-20 bg-palha py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-6">
            <TituloSecao rotulo="Seu projeto começa aqui" titulo="Conte sobre a sua propriedade" texto="Em 1 minuto você manda as informações e um especialista responde no WhatsApp com a melhor solução para a sua área." />
            <ul className="space-y-3">
              {["Dimensionamento técnico", "Economia de água e insumos", "Maior retorno sobre o investimento"].map((t) => (
                <li key={t} className="flex items-center gap-3 font-semibold"><span className="grid size-7 place-items-center rounded-full bg-broto"><Icone nome="check" className="size-4 text-mata" /></span>{t}</li>
              ))}
            </ul>
          </div>
          <FormProjeto />
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="container-site py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <TituloSecao rotulo="Dúvidas frequentes" titulo="Perguntas que o produtor faz" />
          <Faq perguntas={perguntas} />
        </div>
      </section>
    </>
  );
}

function SlideDrone({ rotulo, titulo, texto, href, whatsapp, claro = false }: { rotulo: string; titulo: string; texto: string; href: string; whatsapp: string; claro?: boolean }) {
  return (
    <div className="max-w-xl">
      <p className={`mb-6 inline-block rounded-full border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.28em] backdrop-blur ${claro ? "border-folha/40 bg-white/70 text-folha" : "border-white/25 bg-white/10 text-broto"}`}>{rotulo}</p>
      <h2 className="titulo mb-7 text-6xl sm:text-7xl lg:text-8xl">{titulo}</h2>
      <p className={`mb-10 max-w-[460px] text-lg leading-relaxed md:text-xl ${claro ? "text-tinta/75" : "text-white/80"}`}>{texto}</p>
      <div className="flex flex-wrap items-center gap-3">
        <a href={linkSetor("drones", whatsapp)} target="_blank" rel="noopener" className="btn-zap group min-h-[60px] gap-3 !py-2 !pr-2 !pl-7 text-base transition hover:scale-[1.03] hover:shadow-2xl md:text-lg">
          Pedir orçamento
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-mata transition-transform duration-300 group-hover:rotate-12"><Icone nome="seta" className="size-5 -rotate-45" /></span>
        </a>
        <Link href={href} className={`${claro ? "btn-escuro" : "btn-claro"} !px-7 !py-4 text-base`}>Saiba mais</Link>
      </div>
    </div>
  );
}
