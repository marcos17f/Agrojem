import type { Metadata } from "next";
import { Painel } from "./_componentes/Painel";

// Painel fora do Google: noindex aqui + X-Robots-Tag no middleware + Disallow no robots.txt
export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | Painel Agrojem" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <Painel>{children}</Painel>;
}
