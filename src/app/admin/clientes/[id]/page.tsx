import { FichaCliente } from "../../_componentes/FichaCliente";

export const metadata = { title: "Ficha do cliente" };

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  return <FichaCliente id={(await params).id} />;
}
