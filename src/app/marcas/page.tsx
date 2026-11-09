import Link from "next/link";
import { HeroInterno } from "@/components/Secao";
import { produtos } from "@/lib/produtos";
import { meta } from "@/lib/seo";

export const metadata = meta({
  titulo: "Marcas que trabalhamos",
  descricao: "DJI Agriculture, DJI Enterprise, Senninger, Rain Bird, Hunter, Tigre e mais: as marcas da Agrojem & Multigrãos em Bom Jesus (PI).",
  caminho: "/marcas/",
});

// Marcas saem do próprio catálogo: produto novo com marca nova aparece aqui sozinho.
const ignorar = new Set(["Diversas", "Projeto Multigrãos"]);

export default async function MarcasPage() {
  const marcas = Object.entries(
    Object.groupBy((await produtos()).filter((p) => !ignorar.has(p.marca)), (p) => p.marca),
  ).sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
  return (
    <>
      <HeroInterno rotulo="Marcas" titulo={<>Marcas que <span className="text-broto">confiamos</span></>} texto="Trabalhamos com fabricantes reconhecidos em drones, irrigação, insumos e madeira tratada." />

      <section className="container-site grid gap-6 py-20 sm:grid-cols-2 lg:grid-cols-3">
        {marcas.map(([marca, itens]) => (
          <div key={marca} className="rounded-3xl border border-mata/10 bg-white p-6">
            <h2 className="font-display text-2xl tracking-wide text-mata uppercase">{marca}</h2>
            <ul className="mt-4 space-y-1 text-sm">
              {itens!.map((p) => (
                <li key={p.slug}><Link href={`/produtos/${p.slug}/`} className="text-tinta/70 hover:text-folha">{p.nome}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
