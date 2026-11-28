import Link from "next/link";
import { BotaoCookies } from "@/components/BotaoCookies";
import { Icone } from "@/components/Icone";
import { JsonLd } from "@/components/JsonLd";
import { HeroInterno } from "@/components/Secao";
import { carregarSite } from "@/lib/loja";
import { jsonLdBreadcrumb, meta } from "@/lib/seo";
import { linkSetor } from "@/lib/whatsapp";

export async function generateMetadata() {
  const { site } = await carregarSite();
  return meta({
    titulo: "Política de Privacidade e LGPD",
    descricao: `Como a ${site.nome} coleta, utiliza e protege seus dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).`,
    caminho: "/privacidade/",
  });
}

export default async function PrivacidadePage() {
  const { site, enderecoCompleto } = await carregarSite();
  return (
    <>
      <HeroInterno
        rotulo="Privacidade · LGPD"
        titulo={<>Política de <span className="text-broto">privacidade</span></>}
        texto={`Transparência sobre como a ${site.nomeCompleto} trata os dados informados nos pedidos de orçamento, no WhatsApp e na navegação do site.`}
      />

      <article className="container-site max-w-4xl space-y-10 py-16 text-tinta/85">
        <section className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10 sm:p-8">
          <h2 className="titulo text-3xl text-mata">1. Quais dados coletamos</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed sm:text-base">
            <li>
              <strong>Pedidos de orçamento no site:</strong> nome, número de WhatsApp, cidade/UF, itens selecionados e observações que você preencher voluntariamente ao enviar seu pedido.
            </li>
            <li>
              <strong>Atendimento pelo WhatsApp:</strong> número de telefone, nome de perfil e mensagens trocadas com a nossa equipe para responder dúvidas, montar propostas e acompanhar entregas ou visitas técnicas.
            </li>
            <li>
              <strong>Navegação e métricas:</strong> registramos contagens agregadas de cliques nos botões de WhatsApp sem armazenar cookies ou dados pessoais. O <strong>Google Analytics 4</strong> só é carregado se você clicar em <em>Aceitar</em> no aviso de cookies.
            </li>
            <li>
              <strong>Lista de orçamento local:</strong> os itens que você adiciona ao carrinho ficam salvos apenas no navegador do seu aparelho até que você decida enviar o pedido.
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10 sm:p-8">
          <h2 className="titulo text-3xl text-mata">2. Para que usamos seus dados</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed sm:text-base">
            <li>Elaborar e enviar orçamentos, propostas comerciais e dimensionamentos técnicos solicitados por você.</li>
            <li>Organizar o atendimento entre nossas frentes (drones, irrigação e insumos), agendar visitas e cumprir obrigações pós-venda.</li>
            <li>Enviar novidades e promoções <strong>somente</strong> se você marcar o consentimento de promoções — nunca vendemos ou compartilhamos sua lista de contatos com terceiros para publicidade.</li>
          </ul>
        </section>

        <section className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10 sm:p-8">
          <h2 className="titulo text-3xl text-mata">3. Retenção, anonimização e cancelamento</h2>
          <p className="text-sm leading-relaxed sm:text-base">
            Mantemos seus dados apenas pelo tempo necessário para o atendimento comercial, cumprimento de garantias e obrigações legais.
            Pedidos de orçamento enviados pelo site sem fechamento de venda e sem autorização para promoções são <strong>anonimizados automaticamente</strong> após o prazo configurado em nossa rotina de retenção LGPD.
          </p>
          <p className="text-sm leading-relaxed sm:text-base">
            Para parar de receber mensagens promocionais no WhatsApp a qualquer momento, basta responder <strong>SAIR</strong>, <strong>PARAR</strong> ou <strong>STOP</strong> — o descadastro é registrado imediatamente.
          </p>
        </section>

        <section className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-mata/10 sm:p-8">
          <h2 className="titulo text-3xl text-mata">4. Cookies e preferências</h2>
          <p className="text-sm leading-relaxed sm:text-base">
            Você pode aceitar, recusar ou alterar sua escolha sobre cookies de análise (Google Analytics 4) a qualquer momento, sem prejuízo à navegação ou ao envio de orçamentos.
          </p>
          <div className="pt-2">
            <BotaoCookies className="btn bg-palha text-sm text-tinta hover:bg-areia" />
          </div>
        </section>

        <section className="space-y-4 rounded-3xl bg-mata p-6 text-white sm:p-8">
          <h2 className="titulo text-3xl text-white">5. Seus direitos e canal de contato (LGPD)</h2>
          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            Nos termos do art. 18 da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode solicitar a confirmação, acesso, correção, revogação de consentimento ou eliminação dos seus dados pessoais falando diretamente com a nossa equipe:
          </p>
          <p className="text-sm text-white/85">
            <strong>{site.nomeCompleto}</strong> — {enderecoCompleto} · WhatsApp {site.telefoneExibicao}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href={linkSetor("geral", site.whatsapp)} target="_blank" rel="noopener" className="btn-zap text-sm">
              <Icone nome="zap" className="size-4" /> Falar pelo WhatsApp
            </a>
            <Link href="/contato/" className="btn bg-white/10 text-sm text-white hover:bg-white/20">
              Página de contato
            </Link>
          </div>
        </section>
      </article>

      <JsonLd dados={jsonLdBreadcrumb([{ nome: "Início", caminho: "/" }, { nome: "Política de Privacidade", caminho: "/privacidade/" }])} />
    </>
  );
}
