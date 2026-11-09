import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BotaoAdicionar } from "@/components/BotaoAdicionar";
import { CardProduto } from "@/components/CardProduto";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { PaginaDrone } from "@/components/PaginaDrone";
import { buscarProduto, categorias, produtos, produtosDaCategoria, slugAtual } from "@/lib/produtos";
import { carregarSite } from "@/lib/loja";
import { jsonLdBreadcrumb, jsonLdProduto, meta } from "@/lib/seo";
import { dadosClique, linkProduto, setorDoProduto } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> }; // Next 15: params é uma Promise

/**
 * Gera uma página HTML estática por produto no build (paralelo: rota pré-renderizada no Angular SSG).
 * Produto novo cadastrado no painel é gerado no primeiro acesso (dynamicParams) e fica em cache até a próxima revalidação.
 */
export async function generateStaticParams() {
  return (await produtos()).map((p) => ({ slug: p.slug }));
}
export const dynamicParams = true;

export async function generateMetadata({ params }: Props) {
  const p = await buscarProduto((await params).slug);
  if (!p) return {};
  return meta({
    titulo: p.metaTitulo ?? `${p.nome} em Bom Jesus (PI)`,
    descricao: p.metaDescricao ?? `${p.resumo} ${p.marca}. Orçamento rápido pelo WhatsApp na Agrojem & Multigrãos.`,
    caminho: `/produtos/${p.slug}/`,
    imagem: p.imagem,
  });
}

export default async function ProdutoPage({ params }: Props) {
  const { slug } = await params;
  const p = await buscarProduto(slug);
  if (!p) {
    const atual = await slugAtual(slug);
    if (atual) permanentRedirect(`/produtos/${atual}/`);
    notFound();
  }
  const [{ site }, cats] = await Promise.all([carregarSite(), categorias()]);

  const azul = p.divisao === "multigraos";
  const relacionados = (await produtosDaCategoria(p.categoria)).filter((r) => r.slug !== p.slug).slice(0, 4);

  return (
    <>
      {p.categoria === "drones" ? <PaginaDrone p={p} /> : <>
      <section className="bg-mata pt-28 pb-6 text-white">
        <nav aria-label="Trilha" className="container-site text-sm text-white/60">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/" className="hover:text-white">Início</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={`/produtos/?categoria=${p.categoria}`} className="hover:text-white">{cats[p.categoria]?.nome}</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-white">{p.nome}</li>
          </ol>
        </nav>
      </section>

      <article className="container-site grid gap-12 py-14 lg:grid-cols-2">
        <div className={`relative aspect-[4/3] self-start overflow-hidden rounded-[2rem] ${azul ? "bg-gradient-to-br from-anil to-agua" : "bg-gradient-to-br from-mata to-folha"}`}>
          {p.imagem ? (
            <Image src={p.imagem} alt={`${p.nome} – ${p.marca}`} fill priority sizes="(min-width:1024px) 50vw, 100vw" className={p.imagem.endsWith(".png") ? "object-contain p-10 drop-shadow-[0_24px_30px_rgba(0,0,0,.45)]" : "object-cover"} />
          ) : (
            <div className="grid h-full place-items-center"><Icone nome={p.icone} className="size-40 text-white/85" /></div>
          )}
          {p.selo && <span className="absolute top-5 left-5 rounded-full bg-broto px-4 py-1.5 text-xs font-extrabold text-mata uppercase">{p.selo}</span>}
          {p.credito && (
            <a href={p.credito.fonte} target="_blank" rel="noopener" className="absolute right-4 bottom-3 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/80 hover:text-white">
              Foto: {p.credito.autor} · {p.credito.licenca}
            </a>
          )}
        </div>

        <div className="space-y-6">
          <p className={`rotulo ${azul ? "text-anil" : "text-folha"}`}>{cats[p.categoria]?.nome} · {p.marca}</p>
          <h1 className="titulo text-5xl text-mata sm:text-6xl">{p.nome}</h1>
          <p className="text-lg text-tinta/75">{p.descricao}</p>

          <ul className="space-y-2">
            {p.destaques.map((d) => (
              <li key={d} className="flex items-center gap-3 font-semibold">
                <span className="grid size-6 place-items-center rounded-full bg-broto"><Icone nome="check" className="size-3.5 text-mata" /></span>{d}
              </li>
            ))}
          </ul>

          {p.especificacoes && (
            <dl className="grid grid-cols-2 gap-3">
              {p.especificacoes.map((e) => (
                <div key={e.rotulo} className="rounded-2xl bg-white p-4 ring-1 ring-mata/10">
                  <dt className="text-xs font-semibold text-tinta/55">{e.rotulo}</dt>
                  <dd className="font-display text-2xl text-mata">{e.valor}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="flex flex-wrap gap-3 border-t border-mata/10 pt-6">
            <a href={linkProduto(p.nome, site.whatsapp)} {...dadosClique({ origem: "produto", setor: setorDoProduto(p), produtos: [p.slug] })} target="_blank" rel="noopener" className="btn-zap !py-4"><Icone nome="zap" className="size-5" /> Consultar preço no WhatsApp</a>
            <BotaoAdicionar slug={p.slug} nome={p.nome} grande />
          </div>
          <p className="text-xs text-tinta/50">Preços e disponibilidade sob consulta.</p>
        </div>
      </article>
      </>}

      {relacionados.length > 0 && (
        <section className="bg-palha py-20">
          <div className="container-site">
            <h2 className="titulo text-4xl text-mata">Você também pode precisar</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relacionados.map((r) => <CardProduto key={r.slug} produto={r} />)}
            </div>
          </div>
        </section>
      )}

      <JsonLd dados={jsonLdProduto(p)} />
      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Produtos", caminho: "/produtos/" }, { nome: p.nome, caminho: `/produtos/${p.slug}/` }])} />
    </>
  );
}
