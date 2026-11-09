import { FormProjeto } from "@/components/FormProjeto";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno } from "@/components/Secao";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { carregarSite } from "@/lib/loja";
import { linkSetor } from "@/lib/whatsapp";

export async function generateMetadata() {
  const { site, enderecoCompleto } = await carregarSite();
  return meta({
  titulo: "Contato e localização em Bom Jesus (PI)",
  descricao: `Visite a Agrojem & Multigrãos: ${enderecoCompleto}. Atendimento pelo WhatsApp ${site.telefoneExibicao}.`,
  caminho: "/contato/",
  });
}

export default async function ContatoPage() {
  const { site, enderecoCompleto, mapaEmbedUrl, mapaLinkUrl } = await carregarSite();
  const canais = [
    { t: "Drones e peças", d: "Agrojem Drones", href: linkSetor("drones", site.whatsapp) },
    { t: "Irrigação e projetos", d: "Multigrãos Irrigação", href: linkSetor("irrigacao", site.whatsapp) },
    { t: "Insumos e eucalipto", d: "Agrojem Gurguéia Vale", href: linkSetor("geral", site.whatsapp) },
  ];
  return (
    <>
      <HeroInterno rotulo="Contato" titulo={<>Venha nos <span className="text-broto">visitar</span></>} texto={`${enderecoCompleto}. Ou chame no WhatsApp: a gente direciona você para o especialista certo.`} />

      <section className="container-site grid gap-6 py-16 md:grid-cols-3">
        {canais.map((c) => (
          <a key={c.t} href={c.href} target="_blank" rel="noopener" className="group flex items-center gap-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10 transition hover:ring-zap">
            <span className="grid size-14 place-items-center rounded-2xl bg-zap/15 text-zap transition group-hover:bg-zap group-hover:text-white"><Icone nome="zap" className="size-7" /></span>
            <span><span className="block font-extrabold">{c.t}</span><span className="text-sm text-tinta/60">{c.d}</span></span>
          </a>
        ))}
      </section>

      <section className="container-site grid gap-10 pb-24 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-[2rem] ring-1 ring-mata/10">
            <iframe title="Mapa da loja Agrojem & Multigrãos em Bom Jesus (PI)" src={mapaEmbedUrl} className="aspect-[4/3] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          <div className="space-y-2 text-sm">
            <p className="flex gap-2 font-semibold"><Icone nome="pin" className="size-5 text-folha" /> {enderecoCompleto}</p>
            {site.horario.map((h) => <p key={h.dias} className="flex gap-2"><Icone nome="relogio" className="size-5 text-folha" /> {h.dias}: {h.horas}</p>)}
            <a href={mapaLinkUrl} target="_blank" rel="noopener" className="btn-escuro mt-3">Abrir no Google Maps</a>
          </div>
        </div>
        <FormProjeto />
      </section>
      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Contato", caminho: "/contato/" }])} />
    </>
  );
}
