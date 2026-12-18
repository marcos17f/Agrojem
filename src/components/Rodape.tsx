import Link from "next/link";
import { BotaoCookies } from "./BotaoCookies";
import { Icone } from "./Icone";
import { Logo } from "./Logo";
import { carregarSite } from "@/lib/loja";
import { linkSetor } from "@/lib/whatsapp";

export async function Rodape() {
  const { site, enderecoCompleto, mapaLinkUrl } = await carregarSite();
  return (
    <footer className="bg-mata text-white/80">
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="text-sm leading-relaxed">
            {site.marcas.agrojem}, {site.marcas.drones} e {site.marcas.multigraos}: uma loja só, no mesmo endereço, cuidando
            do campo do projeto ao pós-venda.
          </p>
        </div>

        <div>
          <h2 className="rotulo mb-4 text-broto">Navegue</h2>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/drones/">Drones agrícolas DJI</Link></li>
            <li><Link className="hover:text-white" href="/irrigacao/">Irrigação e projetos</Link></li>
            <li><Link className="hover:text-white" href="/produtos/">Catálogo de produtos</Link></li>
            <li><Link className="hover:text-white" href="/orcamento/">Meu orçamento</Link></li>
            <li><Link className="hover:text-white" href="/contato/">Contato e localização</Link></li>
            <li><Link className="hover:text-white" href="/privacidade/">Política de privacidade</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="rotulo mb-4 text-broto">Visite a loja</h2>
          <address className="space-y-3 text-sm not-italic">
            <a href={mapaLinkUrl} target="_blank" rel="noopener" className="flex gap-2 hover:text-white">
              <Icone nome="pin" className="mt-0.5 size-4 shrink-0" />
              {enderecoCompleto}
            </a>
            {site.horario.map((h) => (
              <p key={h.dias} className="flex gap-2">
                <Icone nome="relogio" className="mt-0.5 size-4 shrink-0" />
                {h.dias}: {h.horas}
              </p>
            ))}
          </address>
        </div>

        <div>
          <h2 className="rotulo mb-4 text-broto">Fale com a gente</h2>
          <div className="flex flex-col gap-3 text-sm">
            <a href={linkSetor("drones", site.whatsapp)} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white">
              <Icone nome="zap" className="size-4 text-zap" /> Setor de drones
            </a>
            <a href={linkSetor("irrigacao", site.whatsapp)} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white">
              <Icone nome="zap" className="size-4 text-zap" /> Setor de irrigação
            </a>
            <a href={site.instagram.agrojem} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white">
              <Icone nome="instagram" className="size-4" /> @agrojemgv
            </a>
            <a href={site.instagram.multigraos} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-white">
              <Icone nome="instagram" className="size-4" /> @multigraosirrigacaopiaui
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.nomeCompleto}. Bom Jesus – PI. Desenvolvido por <b className="font-semibold text-white/80">MarcosLab</b></p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <BotaoCookies />
            <span>DJI e Agras são marcas da SZ DJI Technology. Revenda autorizada.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
