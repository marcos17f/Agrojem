import Image from "next/image";
import Link from "next/link";
import { CardProduto } from "@/components/CardProduto";
import { Faq } from "@/components/Faq";
import { FormProjeto } from "@/components/FormProjeto";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno, TituloSecao } from "@/components/Secao";
import { produtosDaCategoria } from "@/lib/produtos";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { linkSetor } from "@/lib/whatsapp";
import { carregarSite } from "@/lib/loja";

export const metadata = meta({
  titulo: "Drones agrícolas DJI Agras em Bom Jesus (PI)",
  descricao: "Compare DJI Agras T25P, T55, T70P e T100. Revenda autorizada DJI Agriculture em Bom Jesus (PI) com treinamento, peças, assistência técnica e pós-venda.",
  caminho: "/drones/",
  imagem: "/img/linha-dji-agras.webp",
});

const motivos = [
  { t: "Economia de insumos", d: "Aplicação na dose certa, sem sobreposição." },
  { t: "Precisão na aplicação", d: "Rota planejada e gota ajustada para cada alvo." },
  { t: "Sem amassamento", d: "Nada de rodado passando por cima da lavoura." },
  { t: "Agilidade operacional", d: "Entra onde o trator não entra, logo depois da chuva." },
  { t: "Mais produtividade", d: "Aplicação no momento certo, colheita melhor." },
];

const servicos = [
  { i: "controle" as const, t: "Treinamento completo", d: "Montagem, planejamento de voo, calibração e segurança para o seu operador." },
  { i: "bico" as const, t: "Assistência técnica", d: "Revisão, diagnóstico e manutenção preventiva da linha Agras." },
  { i: "bateria" as const, t: "Peças originais", d: "Baterias, carregadores, hélices, bicos e componentes de reposição." },
  { i: "check" as const, t: "Pós-venda diferenciado", d: "Acompanhamos a sua operação depois da compra, safra após safra." },
];

const indicado: Record<string, string> = {
  "dji-agras-t100": "Grandes áreas e prestadores de serviço",
  "dji-agras-t70p": "Médias e grandes propriedades",
  "dji-agras-t55": "Quem quer a nova geração Agras",
  "dji-agras-t25p": "Áreas menores, operação individual",
};

const perguntas = [
  { p: "Qual drone DJI Agras é melhor para a minha fazenda?", r: "Depende do tamanho da área, da janela de aplicação e de quantas pessoas vão operar. O T25P é compacto e opera com uma pessoa; o T70P equilibra capacidade e agilidade; o T100 é para grandes áreas. Fale com a equipe para um dimensionamento." },
  { p: "Vocês fazem demonstração?", r: "Entre em contato pelo WhatsApp para combinar uma demonstração com a equipe Agrojem Drones." },
  { p: "Tem peça de reposição aqui na região?", r: "Sim, trabalhamos com peças e acessórios da linha Agras na loja de Bom Jesus." },
];

export default async function DronesPage() {
  const { site } = await carregarSite();
  const drones = await produtosDaCategoria("drones");
  const pecas = await produtosDaCategoria("pecas-drone");
  const extras = [...(await produtosDaCategoria("drones-profissionais")), ...(await produtosDaCategoria("geradores")), ...(await produtosDaCategoria("softwares"))];
  const linhas = ["Tanque de pulverização", "Tanque de espalhamento", "Içamento de carga", "Vazão de pulverização"];

  return (
    <>
      <HeroInterno rotulo="Agrojem Drones · Revenda DJI Agriculture" titulo={<>O futuro da sua lavoura <span className="text-broto">já começou</span></>} texto="Com um drone agrícola você reduz desperdício, otimiza aplicações e toma decisões mais inteligentes no campo. Do treinamento ao pós-venda, a Agrojem está do seu lado.">
        <div className="flex flex-wrap gap-3 pt-2">
          <a href={linkSetor("drones", site.whatsapp)} target="_blank" rel="noopener" className="btn-zap"><Icone nome="zap" className="size-4" /> Quero uma demonstração</a>
          <a href="#comparar" className="btn-claro">Comparar modelos</a>
        </div>
      </HeroInterno>

      <section className="container-site py-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {drones.map((p) => <CardProduto key={p.slug} produto={p} />)}
        </div>
      </section>

      {/* Comparativo — tabela de verdade (boa para acessibilidade e para o Google ler) */}
      <section id="comparar" className="scroll-mt-24 bg-white py-20">
        <div className="container-site">
          <TituloSecao rotulo="Comparativo" titulo="Qual Agras é o seu?" texto="Dados de referência do fabricante. Confirme a configuração com a nossa equipe." />
          <div className="mt-10 overflow-x-auto rounded-3xl border border-mata/10">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Comparativo entre os modelos DJI Agras</caption>
              <thead className="bg-mata text-white">
                <tr>
                  <th scope="col" className="p-5 font-bold">Característica</th>
                  {drones.map((d) => <th key={d.slug} scope="col" className="p-5 font-display text-xl tracking-wide uppercase">{d.nome.replace("DJI ", "")}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-mata/10">
                <tr className="bg-areia/60">
                  <th scope="row" className="p-5 font-semibold">Indicado para</th>
                  {drones.map((d) => <td key={d.slug} className="p-5">{indicado[d.slug]}</td>)}
                </tr>
                {linhas.map((l) => (
                  <tr key={l}>
                    <th scope="row" className="p-5 font-semibold">{l}</th>
                    {drones.map((d) => {
                      const v = d.especificacoes?.find((e) => e.rotulo === l || (l === "Tanque de pulverização" && e.rotulo === "Carga de pulverização") || (l === "Tanque de espalhamento" && e.rotulo === "Espalhamento"));
                      return <td key={d.slug} className="p-5">{v?.valor ?? "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-mata py-24 text-white">
        <Image src="/img/drone-dji-agras.webp" alt="" fill sizes="100vw" className="object-cover opacity-15" />
        <div className="container-site relative">
          <TituloSecao claro rotulo="5 motivos" titulo="Para ter um drone na sua fazenda" />
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {motivos.map((m, i) => (
              <li key={m.t} className="rounded-3xl bg-white/10 p-6">
                <span className="font-display text-5xl text-broto">{i + 1}</span>
                <h3 className="mt-3 font-extrabold">{m.t}</h3>
                <p className="mt-1 text-sm text-white/70">{m.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-site py-24">
        <TituloSecao rotulo="Depois da compra" titulo={<>Mais que vender drones, <span className="text-folha">entregamos solução</span></>} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {servicos.map((s) => (
            <div key={s.t} className="rounded-3xl border border-mata/10 bg-white p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-broto/25 text-folha"><Icone nome={s.i} /></span>
              <h3 className="mt-5 font-extrabold">{s.t}</h3>
              <p className="mt-2 text-sm text-tinta/70">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-palha py-24">
        <div className="container-site">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <TituloSecao rotulo="Peças e acessórios" titulo="Seu drone sempre voando" />
            <Link href="/produtos/?categoria=pecas-drone" className="btn-escuro">Ver todas as peças <Icone nome="seta" className="size-4" /></Link>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pecas.slice(0, 4).map((p) => <CardProduto key={p.slug} produto={p} />)}
          </div>
        </div>
      </section>

      <section className="container-site py-24">
        <TituloSecao rotulo="Além da pulverização" titulo="Mapeamento, energia e software" texto="Drones profissionais para enxergar a lavoura, geradores para o campo e softwares para transformar voo em mapa." />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {extras.map((p) => <CardProduto key={p.slug} produto={p} />)}
        </div>
      </section>

      <section className="container-site grid gap-12 py-24 lg:grid-cols-2">
        <div className="space-y-10">
          <TituloSecao rotulo="Fale com a equipe" titulo="Qual drone é o ideal para você?" texto="Mande os dados da sua área e a gente indica o modelo e a configuração certa." />
          <Faq perguntas={perguntas} />
        </div>
        <FormProjeto inicial="drone" />
      </section>

      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Drones DJI", caminho: "/drones/" }])} />
    </>
  );
}
