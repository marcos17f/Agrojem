import { HeroInterno } from "@/components/Secao";
import { ListaOrcamento } from "@/components/ListaOrcamento";
import { meta } from "@/lib/seo";

export const metadata = {
  ...meta({ titulo: "Meu orçamento", descricao: "Revise os itens e envie seu pedido de orçamento pelo WhatsApp.", caminho: "/orcamento/" }),
  robots: { index: false, follow: true }, // página pessoal: não precisa aparecer no Google
};

export default function OrcamentoPage() {
  return (
    <>
      <HeroInterno rotulo="Orçamento" titulo="Revise e envie pelo WhatsApp" texto="Ajuste as quantidades, coloque seus dados e mande tudo de uma vez para a nossa equipe." />
      <section className="container-site py-16">
        <ListaOrcamento />
      </section>
    </>
  );
}
