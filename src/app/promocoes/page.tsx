import Image from "next/image";
import Link from "next/link";
import { CardProduto } from "@/components/CardProduto";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno, TituloSecao } from "@/components/Secao";
import { carregarSite } from "@/lib/loja";
import { produtos as carregarProdutos } from "@/lib/produtos";
import { diaMes, promocoesAtivas } from "@/lib/promocoes";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { dadosClique, linkWhatsApp } from "@/lib/whatsapp";

export const metadata = meta({
  titulo: "Promoções e ofertas da semana",
  descricao: "Ofertas da Agrojem & Multigrãos em Bom Jesus (PI): drones DJI Agras, peças e irrigação com condição especial. Chame no WhatsApp.",
  caminho: "/promocoes/",
});

/** Página estática revalidada pela tag "promocoes" (a API avisa ao criar/editar e na virada do dia). */
export default async function PromocoesPage() {
  const [promocoes, produtos, { site }] = await Promise.all([promocoesAtivas(), carregarProdutos(), carregarSite()]);

  return (
    <>
      <HeroInterno rotulo="Ofertas" titulo={<>Promoções da <span className="text-broto">semana</span></>} texto="Condições especiais por tempo limitado. Viu algo que interessa? Chame no WhatsApp e a equipe confirma estoque e valores." />

      <section className="container-site space-y-20 py-16">
        {promocoes.length === 0 && (
          <div className="rounded-3xl border border-dashed border-mata/20 p-12 text-center">
            <p className="text-lg font-semibold">Nenhuma promoção no ar agora.</p>
            <p className="mt-2 text-tinta/60">Vale dar uma olhada no catálogo ou perguntar no WhatsApp: sempre tem condição para quem fecha na loja.</p>
            <Link href="/produtos/" className="btn-escuro mt-6">Ver catálogo <Icone nome="seta" className="size-4" /></Link>
          </div>
        )}

        {promocoes.map((p) => {
          const itens = produtos.filter((x) => p.produtos.includes(x.slug));
          const mensagem = `Olá! Vi no site a promoção *${p.titulo}* (${p.condicao}) e quero essa oferta. Pode me passar os detalhes?`;
          return (
            <article key={p.slug} id={p.slug} className="scroll-mt-28 space-y-10">
              <div className="grid items-center gap-8 overflow-hidden rounded-[2rem] bg-white ring-1 ring-mata/10 lg:grid-cols-2">
                <div className="relative aspect-[16/9] bg-gradient-to-br from-mata to-folha lg:aspect-auto lg:h-full lg:min-h-80">
                  {p.banner ? (
                    <Image src={p.banner} alt={p.titulo} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center"><Icone nome="check" className="size-24 text-white/80" /></div>
                  )}
                  <span className="absolute top-4 left-4 rounded-full bg-zap px-4 py-1.5 text-xs font-extrabold text-white uppercase">Promoção</span>
                </div>
                <div className="space-y-5 p-6 sm:p-10">
                  <p className="rotulo text-folha">Válida até {diaMes(p.fim)}</p>
                  <h2 className="titulo text-4xl text-mata sm:text-5xl">{p.titulo}</h2>
                  <p className="inline-block rounded-2xl bg-broto px-4 py-2 font-extrabold text-mata">{p.condicao}</p>
                  <p className="text-tinta/75">{p.descricao}</p>
                  <a href={linkWhatsApp(mensagem, site.whatsapp)} target="_blank" rel="noopener" className="btn-zap !py-4"
                    {...dadosClique({ origem: "promocao", produtos: p.produtos })}>
                    <Icone nome="zap" className="size-5" /> Quero essa oferta
                  </a>
                </div>
              </div>
              {itens.length > 0 && (
                <div className="space-y-8">
                  <TituloSecao rotulo="Produtos da oferta" titulo={itens.length === 1 ? "Produto incluído" : "Produtos incluídos"} />
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {itens.map((x) => <CardProduto key={x.slug} produto={x} />)}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {promocoes.length > 0 && (
        <JsonLd
          dados={{
            "@context": "https://schema.org",
            "@type": "OfferCatalog",
            name: "Promoções Agrojem & Multigrãos",
            url: `${site.url}/promocoes/`,
            itemListElement: promocoes.map((p) => ({
              "@type": "Offer",
              name: p.titulo,
              description: `${p.condicao}. ${p.descricao}`,
              url: `${site.url}/promocoes/#${p.slug}`,
              validFrom: p.inicio,
              validThrough: `${p.fim}T23:59:59-03:00`,
              availability: "https://schema.org/InStock",
              seller: { "@id": `${site.url}/#loja` },
              ...(p.banner && { image: p.banner.startsWith("http") ? p.banner : `${site.url}${p.banner}` }),
              itemOffered: produtos.filter((x) => p.produtos.includes(x.slug)).map((x) => ({ "@type": "Product", name: x.nome, url: `${site.url}/produtos/${x.slug}/` })),
            })),
          }}
        />
      )}
      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Promoções", caminho: "/promocoes/" }])} />
    </>
  );
}
