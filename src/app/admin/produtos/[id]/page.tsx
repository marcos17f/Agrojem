import { FormProduto } from "../../_componentes/FormProduto";

export const metadata = { title: "Editar produto" };

export default async function EditarProduto({ params }: { params: Promise<{ id: string }> }) {
  return <FormProduto id={(await params).id} />;
}
