import { Suspense } from "react";
import { Catalogo } from "@/components/Catalogo";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno } from "@/components/Secao";
import { categorias, produtos as carregarProdutos } from "@/lib/produtos";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = meta({
  titulo: "Catálogo: drones DJI, peças, irrigação e insumos",
  descricao: "Drones DJI Agras, baterias e peças, aspersores Senninger, automação Rain Bird, tubos Tigre, sementes e eucalipto tratado. Monte seu orçamento e receba pelo WhatsApp.",
  caminho: "/produtos/",
});

export default async function ProdutosPage() {
  const [produtos, cats] = await Promise.all([carregarProdutos(), categorias()]);
  return (
    <>
      <HeroInterno rotulo="Catálogo" titulo={<>Monte seu <span className="text-broto">orçamento</span></>} texto="Escolha os produtos, ajuste as quantidades e envie a lista completa pelo WhatsApp. A equipe responde com preço, prazo e condições." />
      <section className="container-site py-16">
        {/* Suspense é obrigatório no export estático quando o client component lê a query string */}
        <Suspense fallback={<p className="text-tinta/60">Carregando catálogo…</p>}>
          <Catalogo produtos={produtos} categorias={cats} />
        </Suspense>
      </section>
      <JsonLd
        dados={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: produtos.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/produtos/${p.slug}/`, name: p.nome })),
        }}
      />
      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Produtos", caminho: "/produtos/" }])} />
    </>
  );
}
