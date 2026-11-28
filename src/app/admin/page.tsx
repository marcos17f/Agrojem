"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Titulo, usePainel } from "./_componentes/Painel";
import { api, mensagemDe } from "./_lib/api";
import type { NavBadges } from "./_lib/nav.config";
import type { LojaAdmin, Metricas, ProdutoAdmin, PromocaoAdmin } from "./_lib/tipos";

/** AAAA-MM-DD de hoje no fuso da loja. */
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" });
const somarDias = (dia: string, n: number) => new Date(new Date(`${dia}T12:00:00`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const diaMes = (dia: string) => dia.split("-").reverse().slice(0, 2).join("/");

interface Dados {
  metricas: Metricas;
  produtos: ProdutoAdmin[];
  promocoes: PromocaoAdmin[];
  loja: LojaAdmin | null;
}

/** Tela inicial do painel: o que está trazendo cliente e o que precisa de atenção. Só lê o que as outras telas já usam. */
export default function AdminInicio() {
  const { avisar, sessao } = usePainel();
  const [dados, setDados] = useState<Dados | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [badgesCrm, setBadgesCrm] = useState<NavBadges | null>(null);

  const carregar = useCallback(() => {
    if (!sessao) return;
    if (sessao.perfil === "VENDEDOR" || sessao.perfil === "FINANCEIRO") {
      api<NavBadges>("/admin/nav/badges")
        .then(setBadgesCrm)
        .catch(() => setBadgesCrm({ funilAbertos: 0, agendaHoje: 0, conversasNaoLidas: 0 }));
      return;
    }
    setErroCarga(null);
    Promise.all([
      api<Metricas>("/admin/metricas?dias=30"),
      api<ProdutoAdmin[]>("/admin/produtos"),
      api<PromocaoAdmin[]>("/admin/promocoes"),
      api<LojaAdmin>("/admin/loja").catch(() => null),
    ])
      .then(([metricas, produtos, promocoes, loja]) => setDados({ metricas, produtos, promocoes, loja }))
      .catch((e) => {
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [avisar, sessao]);

  useEffect(() => { carregar(); }, [carregar]);

  const primeiroNome = sessao?.nome.split(" ")[0];

  if (sessao?.perfil === "VENDEDOR") {
    return (
      <>
        <Titulo titulo={primeiroNome ? `Olá, ${primeiroNome}` : "Início"} texto="Resumo da sua operação comercial hoje.">
          <Link href="/admin/funil/novo/" className="btn-escuro">+ Novo orçamento</Link>
          <Link href="/admin/produtos/" className="btn bg-palha text-tinta hover:bg-white">Consultar catálogo</Link>
        </Titulo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Cartao rotulo="Negócios em aberto" valor={badgesCrm?.funilAbertos ?? 0} href="/admin/funil/" detalhe="Ver quadro do funil" />
          <Cartao rotulo="Compromissos de hoje" valor={badgesCrm?.agendaHoje ?? 0} href="/admin/agenda/" detalhe="Ver agenda de visitas e entregas" />
          <Cartao rotulo="Conversas não lidas" valor={badgesCrm?.conversasNaoLidas ?? 0} href="/admin/conversas/" detalhe="Atender clientes no WhatsApp" />
        </div>
      </>
    );
  }

  if (sessao?.perfil === "FINANCEIRO") {
    return (
      <>
        <Titulo titulo={primeiroNome ? `Olá, ${primeiroNome}` : "Início"} texto="Acesso rápido à gestão financeira e relatórios.">
          <Link href="/admin/financeiro/" className="btn-escuro">Abrir Financeiro</Link>
          <Link href="/admin/relatorios/" className="btn bg-palha text-tinta hover:bg-white">Ver Relatórios</Link>
        </Titulo>
      </>
    );
  }

  return (
    <>
      <Titulo titulo={primeiroNome ? `Olá, ${primeiroNome}` : "Início"} texto="Resumo do site: contatos pelo WhatsApp, catálogo e promoções.">
        <Link href="/admin/produtos/novo/" className="btn-escuro">+ Novo produto</Link>
        <Link href="/admin/marketing/promocoes/nova/" className="btn bg-palha text-tinta hover:bg-white">+ Nova promoção</Link>
        <Link href="/" target="_blank" className="btn bg-palha text-tinta hover:bg-white">Ver site</Link>
      </Titulo>
      {!dados ? (
        erroCarga ? (
          <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="font-bold text-red-700">{erroCarga}</p>
            <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
          </div>
        ) : (
          <p className="text-tinta/60">Carregando…</p>
        )
      ) : (
        <Resumo dados={dados} admin={sessao?.perfil === "ADMIN"} />
      )}
    </>
  );
}

function Resumo({ dados, admin }: { dados: Dados; admin: boolean }) {
  const { metricas, produtos, promocoes, loja } = dados;
  const dia = hoje();

  // série dos 30 dias com zeros nos dias sem clique
  const porDia = new Map(metricas.porDia.map((d) => [d.chave, d.cliques]));
  const serie = Array.from({ length: 30 }, (_, i) => somarDias(dia, i - 29)).map((d) => ({ dia: d, cliques: porDia.get(d) ?? 0 }));
  const semana = serie.slice(-7).reduce((t, d) => t + d.cliques, 0);
  const anterior = serie.slice(-14, -7).reduce((t, d) => t + d.cliques, 0);
  const variacao = anterior ? Math.round(((semana - anterior) / anterior) * 100) : null;
  const maximo = Math.max(1, ...serie.map((s) => s.cliques));

  const ativos = produtos.filter((p) => p.ativo);
  const noAr = promocoes.filter((p) => p.status === "vigente");
  const vencendo = noAr.filter((p) => p.fim <= somarDias(dia, 3));

  const pendencias: { texto: string; href: string }[] = [
    ...ativos.filter((p) => !p.imagem).map((p) => ({ texto: `“${p.nome}” está no site sem foto`, href: `/admin/produtos/${p.id}/` })),
    ...vencendo.map((p) => ({ texto: `Promoção “${p.titulo}” termina em ${diaMes(p.fim)}`, href: `/admin/marketing/promocoes/${p.id}/` })),
    ...(admin && loja && JSON.stringify(loja).includes("PENDENTE") ? [{ texto: "Dados da loja com informação pendente", href: "/admin/configuracoes/loja/" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Cartao rotulo="WhatsApp · últimos 7 dias" valor={semana} href="/admin/relatorios/"
          detalhe={variacao === null ? "sem cliques na semana anterior" : `${variacao >= 0 ? "▲" : "▼"} ${Math.abs(variacao)}% vs. semana anterior`}
          tom={variacao === null ? undefined : variacao >= 0 ? "bom" : "ruim"} />
        <Cartao rotulo="Produtos no site" valor={ativos.length} href="/admin/produtos/"
          detalhe={`${produtos.length - ativos.length} desativado(s)`} />
        <Cartao rotulo="Promoções no ar" valor={noAr.length} href="/admin/marketing/promocoes/"
          detalhe={vencendo.length ? `${vencendo.length} terminando em até 3 dias` : "nenhuma vencendo"} tom={vencendo.length ? "ruim" : undefined} />
      </div>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="rotulo text-folha">Cliques no WhatsApp · 30 dias</p>
          <Link href="/admin/relatorios/" className="text-sm font-bold text-folha hover:underline">Ver métricas →</Link>
        </div>
        <p className="titulo mt-2 text-4xl text-mata">{metricas.total.toLocaleString("pt-BR")}</p>
        <div className="mt-4 flex h-28 items-end gap-px" role="img" aria-label={`Gráfico de cliques por dia: ${metricas.total} nos últimos 30 dias`}>
          {serie.map((s) => (
            <div key={s.dia} title={`${diaMes(s.dia)}: ${s.cliques}`} className="min-w-0 flex-1 rounded-t bg-folha/80"
              style={{ height: `${Math.max(s.cliques ? 4 : 1, (s.cliques / maximo) * 100)}%`, opacity: s.cliques ? 1 : 0.25 }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-tinta/50"><span>{diaMes(serie[0]?.dia ?? dia)}</span><span>hoje</span></div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
          <p className="rotulo text-folha">Mais pedidos no WhatsApp · 30 dias</p>
          {metricas.produtos.length === 0 ? (
            <p className="mt-4 text-sm text-tinta/60">Nenhum produto pedido no período.</p>
          ) : (
            <ol className="mt-4 space-y-2 text-sm">
              {metricas.produtos.slice(0, 5).map((p, i) => (
                <li key={p.slug} className="flex justify-between gap-3 border-t border-mata/5 pt-2 first:border-0 first:pt-0">
                  <span><span className="mr-2 font-bold text-tinta/40">{i + 1}.</span>{p.nome}</span>
                  <span className="font-bold tabular-nums">{p.cliques}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
          <p className="rotulo text-folha">Precisa de atenção</p>
          {pendencias.length === 0 ? (
            <p className="mt-4 text-sm text-tinta/60">Tudo em dia. ✓</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {pendencias.map((p) => (
                <li key={p.texto}>
                  <Link href={p.href} className="flex items-center justify-between gap-3 rounded-xl bg-palha/60 px-3 py-2 hover:bg-palha">
                    <span>{p.texto}</span><span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Cartao({ rotulo, valor, detalhe, href, tom }: { rotulo: string; valor: number; detalhe: string; href: string; tom?: "bom" | "ruim" }) {
  return (
    <Link href={href} className="rounded-3xl bg-white p-5 ring-1 ring-mata/10 transition hover:ring-folha/40 sm:p-6">
      <p className="text-xs font-semibold text-tinta/60">{rotulo}</p>
      <p className="titulo mt-1 text-4xl text-mata">{valor.toLocaleString("pt-BR")}</p>
      <p className={`mt-1 text-xs font-semibold ${tom === "bom" ? "text-folha" : tom === "ruim" ? "text-red-700" : "text-tinta/55"}`}>{detalhe}</p>
    </Link>
  );
}
