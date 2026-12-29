"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icone } from "@/components/Icone";
import { Titulo, usePainel } from "./Painel";
import { FormCliente } from "./FormCliente";
import { api, mensagemDe } from "../_lib/api";
import type { ClienteForm } from "../_lib/esquemas";
import { CULTURAS, FRENTES, ORIGENS, STATUS, dataBr, dataHoraBr, ehGestor, reais, telefone, type Cliente, type Vendedor } from "../_lib/crm";

/** Ficha: dados, orçamentos (abertos e fechados), total comprado, carteira e o histórico dela. */
export function FichaCliente({ id }: { id: string }) {
  const { sessao, avisar, confirmar } = usePainel();
  const [c, setC] = useState<Cliente | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const admin = ehGestor(sessao?.perfil);

  const carregar = useCallback(() => {
    setErroCarga(null);
    api<Cliente>(`/admin/crm/clientes/${id}`)
      .then(setC)
      .catch((e) => {
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [id, avisar]);
  useEffect(carregar, [carregar]);
  useEffect(() => { if (admin) api<Vendedor[]>("/admin/crm/vendedores").then(setVendedores).catch(() => {}); }, [admin]);

  async function salvar(dados: ClienteForm) {
    try {
      setC(await api<Cliente>(`/admin/crm/clientes/${id}`, { metodo: "PUT", corpo: { ...dados, versao: c?.versao } }));
      setEditando(false);
      avisar("Cliente salvo.");
    } catch (e) {
      avisar(mensagemDe(e), "erro");
      throw e;
    }
  }

  async function transferir(vendedorId: string) {
    const para = vendedores.find((v) => String(v.id) === vendedorId);
    if (!(await confirmar(`Passar ${c?.nome} para ${para ? `a carteira de ${para.nome}` : "sem dono"}? Fica registrado.`, "Transferir"))) return;
    try {
      setC(await api<Cliente>(`/admin/crm/clientes/${id}/carteira`, { metodo: "PUT", corpo: { vendedorId: para ? para.id : null } }));
      avisar("Carteira transferida.");
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  async function arquivar() {
    if (!c) return;
    if (!c.arquivado && !(await confirmar(`Arquivar ${c.nome}? Some das listas de trabalho, mas o histórico continua.`, "Arquivar"))) return;
    try {
      setC(await api<Cliente>(`/admin/crm/clientes/${id}/arquivado`, { metodo: "PATCH", corpo: { arquivado: !c.arquivado } }));
      avisar(c.arquivado ? "Cliente reativado." : "Cliente arquivado.");
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  // LGPD: pedido do titular para receber os dados ou ser esquecido
  async function exportar() {
    try {
      const dados = await api<unknown>(`/admin/crm/clientes/${id}/exportar`);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
      link.download = `cliente-${id}-dados-lgpd.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  async function anonimizar() {
    if (!c || !(await confirmar(`Anonimizar ${c.nome}? Nome, WhatsApp, cidade e conversas são apagados para sempre (LGPD). Os números de vendas continuam. Não tem volta.`, "Anonimizar"))) return;
    try {
      setC(await api<Cliente>(`/admin/crm/clientes/${id}/anonimizar`, { metodo: "POST" }));
      avisar("Cliente anonimizado.");
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    }
  }

  if (!c) {
    if (erroCarga) {
      return (
        <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
            <Link href="/admin/clientes/" className="btn bg-palha text-sm text-tinta hover:bg-areia">Voltar</Link>
          </div>
        </div>
      );
    }
    return <p className="text-tinta/60">Carregando…</p>;
  }
  const abertos = c.orcamentos.filter((o) => o.status !== "GANHO" && o.status !== "PERDIDO");

  return (
    <>
      <Titulo titulo={c.nome} texto={`${c.cidade}${c.uf ? ` – ${c.uf}` : ""} · ${telefone(c.whatsapp)} · cliente desde ${dataBr(c.criadoEm)}${c.arquivado ? " · ARQUIVADO" : ""}`}>
        <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener" className="btn-zap"><Icone nome="zap" className="size-4" /> Conversar</a>
        <Link href={`/admin/funil/novo/?cliente=${c.id}`} className="btn-escuro">+ Orçamento</Link>
        <Link href="/admin/clientes/" className="btn bg-palha text-tinta hover:bg-white">Clientes</Link>
      </Titulo>

      <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Bloco rotulo="Total comprado" valor={reais(c.totalGanho)} destaque />
        <Bloco rotulo="Última compra" valor={c.ultimaCompra ? dataBr(c.ultimaCompra) : "—"} />
        <Bloco rotulo="Em aberto" valor={String(abertos.length)} />
        <Bloco rotulo="Carteira" valor={c.vendedor?.nome ?? "Sem dono"} />
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-lg font-extrabold">Orçamentos</h2>
            {c.orcamentos.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-mata/20 p-8 text-center text-sm text-tinta/60">Nenhum orçamento ainda.</p>
            ) : (
              <ul className="space-y-2">
                {c.orcamentos.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/funil/?abrir=${o.id}`} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-mata/10 hover:ring-folha/40">
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{FRENTES[o.frente]} · {STATUS[o.status]}</span>
                        <span className="block text-xs text-tinta/60">nº {o.id} · {dataBr(o.criadoEm)} · {o.vendedor?.nome ?? "fila aberta"}</span>
                      </span>
                      <span className="font-extrabold tabular-nums">{reais(o.status === "GANHO" ? o.valorFinal : o.valorProposta)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-extrabold">Histórico da carteira</h2>
            {c.carteira.length === 0 ? (
              <p className="text-sm text-tinta/60">Nunca teve vendedor responsável.</p>
            ) : (
              <ol className="space-y-2 border-l-2 border-mata/15 pl-4 text-sm">
                {c.carteira.map((t, n) => (
                  <li key={n}>
                    <p className="font-semibold">{t.de?.nome ?? "Sem dono"} → {t.para?.nome ?? "Sem dono"}</p>
                    <p className="text-xs text-tinta/55">{dataHoraBr(t.em)} · por {t.por?.nome}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-6 lg:sticky lg:top-6">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <div className="mb-4 flex items-center justify-between">
              <p className="rotulo text-folha">Dados</p>
              {!editando && <button type="button" onClick={() => setEditando(true)} className="text-sm font-bold text-folha hover:underline">Editar</button>}
            </div>
            {editando ? (
              <FormCliente botao="Salvar" salvar={salvar} inicial={{
                nome: c.nome, whatsapp: telefone(c.whatsapp), cidade: c.cidade, uf: c.uf ?? "", fazendas: c.fazendas ?? "",
                culturas: c.culturas, areaHa: c.areaHa, origem: c.origem, aceitaPromocoes: c.aceitaPromocoes,
              }} />
            ) : (
              <dl className="space-y-3 text-sm">
                <Linha rotulo="Fazenda(s)" valor={c.fazendas ?? "—"} />
                <Linha rotulo="Culturas" valor={c.culturas.length ? c.culturas.map((x) => CULTURAS[x]).join(", ") : "—"} />
                <Linha rotulo="Área" valor={c.areaHa != null ? `${c.areaHa.toLocaleString("pt-BR")} ha` : "—"} />
                <Linha rotulo="Como chegou" valor={ORIGENS[c.origem]} />
                <Linha rotulo="Promoções" valor={c.aceitaPromocoes ? `Aceitou em ${dataHoraBr(c.consentimentoEm)} (${c.consentimentoCanal})` : "Não aceitou"} />
              </dl>
            )}
          </section>

          {admin && (
            <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
              <p className="rotulo text-folha">Administração</p>
              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-tinta/80">Transferir carteira</span>
                <select value={c.vendedor ? String(c.vendedor.id) : ""} onChange={(e) => transferir(e.target.value)} className="campo">
                  <option value="">Sem dono</option>
                  {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
                </select>
              </label>
              <button type="button" onClick={arquivar} className="btn w-full bg-palha text-tinta hover:bg-areia">{c.arquivado ? "Reativar cliente" : "Arquivar cliente"}</button>
              <div className="space-y-2 border-t border-mata/10 pt-4">
                <p className="text-xs font-bold text-tinta/60">LGPD (pedido do cliente)</p>
                <button type="button" onClick={exportar} className="btn w-full bg-palha text-tinta hover:bg-areia">Exportar dados</button>
                <button type="button" onClick={anonimizar} className="btn w-full bg-red-50 text-red-700 hover:bg-red-100">Anonimizar cliente</button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Bloco({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ring-1 ${destaque ? "bg-mata text-white ring-mata" : "bg-white ring-mata/10"}`}>
      <p className={`text-xs font-bold uppercase tracking-wider ${destaque ? "text-broto" : "text-tinta/55"}`}>{rotulo}</p>
      <p className="mt-1 truncate text-xl font-extrabold tabular-nums">{valor}</p>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-wider text-tinta/50">{rotulo}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  );
}
