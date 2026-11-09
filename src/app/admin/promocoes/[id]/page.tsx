import { FormPromocao } from "../../_componentes/FormPromocao";

export const metadata = { title: "Editar promoção" };

export default async function EditarPromocao({ params }: { params: Promise<{ id: string }> }) {
  return <FormPromocao id={(await params).id} />;
}
