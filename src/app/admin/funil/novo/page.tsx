"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Icone } from "@/components/Icone";
import { Campo, Titulo, usePainel } from "../../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../../_lib/api";
import { errosDe, esquemaCliente, esquemaNovoOrcamento } from "../../_lib/esquemas";
import { ehGestor, FRENTES, LISTA_FRENTES, ORIGENS, ORIGENS_PAINEL, telefone, type ClienteResumo, type Detalhe, type Frente, type Item, type Origem, type Vendedor } from "../../_lib/crm";
import type { CategoriaAdmin, ProdutoAdmin } from "../../_lib/tipos";

type NovoCliente = { nome: string; whatsapp: string; cidade: string; uf: string };

/** "+ Novo orçamento": pedido que chegou por telefone, balcão, WhatsApp direto, visita ou indicação. */
export default function NovoOrcamento() {
  const { sessao, avisar } = usePainel();
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<ClienteResumo[]>([]);
  const [cliente, setCliente] = useState<ClienteResumo | null>(null);
  const [novo, setNovo] = useState<NovoCliente | null>(null);
  const [frente, setFrente] = useState<Frente | "">("");
  const [origem, setOrigem] = useState<Origem | "">("");
  const [itens, setItens] = useState<Item[]>([]);
  const [observacao, setObservacao] = useState("");
  const [vendedorId, setVendedorId] = useState("");
  const [catalogo, setCatalogo] = useState<(ProdutoAdmin & { frente?: Frente })[]>([]);
  const [filtroProduto, setFiltroProduto] = useState("");
  const [avulso, setAvulso] = useState("");
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const admin = ehGestor(sessao?.perfil);

  useEffect(() => {
    Promise.all([api<ProdutoAdmin[]>("/admin/produtos"), api<CategoriaAdmin[]>("/admin/categorias")])
      .then(([produtos, cats]) => {
        const frenteDe = new Map(cats.map((c) => [c.slug, c.frente]));
        setCatalogo(produtos.filter((p) => p.ativo).map((p) => ({ ...p, frente: frenteDe.get(p.categoria) })));
      })
      .catch((e) => avisar(mensagemDe(e), "erro"));
    api<Vendedor[]>("/admin/crm/vendedores").then(setVendedores).catch(() => {});
    // vindo da ficha do cliente ("+ Orçamento"): já chega com o cliente escolhido
    const clienteId = new URLSearchParams(window.location.search).get("cliente");
    if (clienteId) api<ClienteResumo>(`/admin/crm/clientes/${Number(clienteId)}`).then(setCliente).catch((e) => avisar(mensagemDe(e), "erro"));
  }, [avisar]);

  // busca de cliente com pausa de 300 ms (não chama a API a cada letra)
  useEffect(() => {
    if (cliente || busca.trim().length < 2) return setAchados([]);
    const t = setTimeout(() => {
      api<ClienteResumo[]>(`/admin/crm/clientes?busca=${encodeURIComponent(busca.trim())}`).then((l) => setAchados(l.slice(0, 8))).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [busca, cliente]);

  const produtosFiltrados = useMemo(() => {
    const t = filtroProduto.trim().toLowerCase();
    return catalogo.filter((p) => (!frente || p.frente === frente) && (!t || p.nome.toLowerCase().includes(t))).slice(0, 12);
  }, [catalogo, filtroProduto, frente]);

  function adicionar(item: Item, frenteDoItem?: Frente) {
    if (!frente && frenteDoItem) setFrente(frenteDoItem);
    setItens((l) => {
      const igual = item.produtoSlug ? l.findIndex((i) => i.produtoSlug === item.produtoSlug) : -1;
      return igual >= 0 ? l.map((i, n) => (n === igual ? { ...i, quantidade: i.quantidade + 1 } : i)) : [...l, item];
    });
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErros({});
    let clienteId = cliente?.id;
    if (!clienteId && novo) {
      const c = esquemaCliente.safeParse({ ...novo, fazendas: "", culturas: [], origem: origem || undefined, aceitaPromocoes: false });
      if (!c.success) return setErros(Object.fromEntries(Object.entries(errosDe(c.error)).map(([k, v]) => [`cliente.${k}`, v])));
    }
    const pedido = {
      clienteId: clienteId ?? (novo ? -1 : undefined), frente: frente || undefined, origem: origem || undefined, itens, observacao,
      vendedorId: admin && vendedorId ? Number(vendedorId) : undefined,
    };
    const dados = esquemaNovoOrcamento.safeParse(pedido);
    if (!dados.success) return setErros(errosDe(dados.error));
    setSalvando(true);
    try {
      if (!clienteId && novo) {
        const criado = await api<{ id: number }>("/admin/crm/clientes", {
          metodo: "POST", corpo: { ...novo, uf: novo.uf.toUpperCase(), origem, culturas: [], aceitaPromocoes: false },
        });
        clienteId = criado.id;
        setCliente({ ...criado, nome: novo.nome, whatsapp: novo.whatsapp, cidade: novo.cidade, origem: origem as Origem, aceitaPromocoes: false, arquivado: false });
        setNovo(null);
      }
      const d = await api<Detalhe>("/admin/crm/orcamentos", { metodo: "POST", corpo: { ...dados.data, clienteId } });
      avisar(d.card.vendedor ? `Orçamento criado com ${d.card.vendedor.nome}.` : "Orçamento criado na fila da frente.");
      router.push(d.card.podeOperar || admin ? `/admin/funil/?abrir=${d.card.id}` : "/admin/funil/");
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  const vendedoresDaFrente = vendedores.filter((v) => !frente || ehGestor(v.perfil) || v.frentes.includes(frente));

  return (
    <>
      <Titulo titulo="Novo orçamento" texto="Para pedidos que chegam por telefone, balcão, WhatsApp direto, visita ou indicação. Os do site entram sozinhos.">
        <Link href="/admin/funil/" className="btn bg-palha text-tinta hover:bg-white">Voltar ao funil</Link>
      </Titulo>
      <form onSubmit={salvar} noValidate className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="rotulo text-folha">1 · Cliente</p>
            {cliente ? (
              <div className="flex items-center gap-3 rounded-2xl bg-areia p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{cliente.nome}</p>
                  <p className="text-xs text-tinta/60">{cliente.cidade} · {telefone(cliente.whatsapp)}{cliente.vendedor ? ` · carteira de ${cliente.vendedor.nome}` : ""}</p>
                </div>
                <button type="button" onClick={() => { setCliente(null); setBusca(""); }} className="text-sm font-bold text-folha hover:underline">Trocar</button>
              </div>
            ) : novo ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo rotulo="Nome" erro={erros["cliente.nome"]}><input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} className="campo" autoFocus /></Campo>
                <Campo rotulo="WhatsApp com DDD" erro={erros["cliente.whatsapp"] ?? erros.whatsapp}><input value={novo.whatsapp} onChange={(e) => setNovo({ ...novo, whatsapp: e.target.value })} inputMode="tel" className="campo" /></Campo>
                <Campo rotulo="Cidade" erro={erros["cliente.cidade"]}><input value={novo.cidade} onChange={(e) => setNovo({ ...novo, cidade: e.target.value })} className="campo" /></Campo>
                <Campo rotulo="UF" erro={erros["cliente.uf"]}><input value={novo.uf} onChange={(e) => setNovo({ ...novo, uf: e.target.value.toUpperCase().slice(0, 2) })} className="campo" placeholder="PI" /></Campo>
                <button type="button" onClick={() => setNovo(null)} className="text-left text-sm font-bold text-folha hover:underline">← Buscar cliente cadastrado</button>
              </div>
            ) : (
              <>
                <Campo rotulo="Buscar por nome, cidade ou WhatsApp" erro={erros.clienteId}>
                  <input value={busca} onChange={(e) => setBusca(e.target.value)} className="campo" placeholder="Ex.: Fazenda Boa Vista ou (89) 9…" />
                </Campo>
                {achados.length > 0 && (
                  <ul className="divide-y divide-mata/10 rounded-2xl ring-1 ring-mata/10">
                    {achados.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => setCliente(c)} className="block w-full px-4 py-2.5 text-left hover:bg-areia">
                          <span className="font-bold">{c.nome}</span> <span className="text-xs text-tinta/60">· {c.cidade} · {telefone(c.whatsapp)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="button" onClick={() => setNovo({ nome: busca.match(/\d/) ? "" : busca, whatsapp: busca.match(/\d/) ? busca : "", cidade: "", uf: "PI" })}
                  className="text-sm font-bold text-folha hover:underline">+ Cadastrar cliente novo</button>
              </>
            )}
          </section>

          <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
            <p className="rotulo text-folha">2 · Itens</p>
            {itens.length > 0 && (
              <ul className="divide-y divide-mata/10 rounded-2xl ring-1 ring-mata/10">
                {itens.map((i, n) => (
                  <li key={n} className="flex items-center gap-3 px-4 py-2">
                    <span className="min-w-0 flex-1 text-sm font-semibold">{i.produtoNome}{!i.produtoSlug && <span className="ml-1 text-xs font-normal text-tinta/50">(avulso)</span>}</span>
                    <input type="number" min={1} max={9999} value={i.quantidade} aria-label={`Quantidade de ${i.produtoNome}`}
                      onChange={(e) => setItens((l) => l.map((x, k) => (k === n ? { ...x, quantidade: Math.max(1, Number(e.target.value) || 1) } : x)))}
                      className="campo !w-20 !py-1.5 text-center" />
                    <button type="button" onClick={() => setItens((l) => l.filter((_, k) => k !== n))} aria-label={`Remover ${i.produtoNome}`}
                      className="grid size-8 place-items-center rounded-full text-tinta/50 hover:bg-red-50 hover:text-red-700"><Icone nome="fechar" className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
            {erros.itens && <p className="text-xs font-semibold text-red-700">{erros.itens}</p>}
            <Campo rotulo="Do catálogo">
              <input value={filtroProduto} onChange={(e) => setFiltroProduto(e.target.value)} className="campo" placeholder={frente ? `Produtos de ${FRENTES[frente]}…` : "Buscar produto…"} />
            </Campo>
            <div className="flex flex-wrap gap-2">
              {produtosFiltrados.map((p) => (
                <button key={p.slug} type="button" onClick={() => adicionar({ produtoSlug: p.slug, produtoNome: p.nome, quantidade: 1 }, p.frente)}
                  className="rounded-full bg-areia px-3 py-1.5 text-xs font-bold hover:bg-palha">+ {p.nome}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={avulso} onChange={(e) => setAvulso(e.target.value)} maxLength={120} className="campo" placeholder="Item fora do catálogo (ex.: tubo PEAD 2&quot; 100 m)" aria-label="Item avulso" />
              <button type="button" onClick={() => { if (avulso.trim()) { adicionar({ produtoNome: avulso.trim(), quantidade: 1 }); setAvulso(""); } }}
                className="btn bg-palha !px-4 text-sm text-tinta hover:bg-areia">Adicionar</button>
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10 lg:sticky lg:top-6">
          <p className="rotulo text-folha">3 · Orçamento</p>
          <Campo rotulo="Frente" erro={erros.frente}>
            <select value={frente} onChange={(e) => setFrente(e.target.value as Frente)} className="campo">
              <option value="" disabled>Escolha…</option>
              {LISTA_FRENTES.map((f) => <option key={f} value={f}>{FRENTES[f]}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Origem" erro={erros.origem ?? erros["cliente.origem"]}>
            <select value={origem} onChange={(e) => setOrigem(e.target.value as Origem)} className="campo">
              <option value="" disabled>Como o pedido chegou?</option>
              {ORIGENS_PAINEL.map((o) => <option key={o} value={o}>{ORIGENS[o]}</option>)}
            </select>
          </Campo>
          {admin && (
            <Campo rotulo="Responsável" erro={erros.vendedorId} ajuda="Automático: vendedor da carteira (se atende a frente) ou fila aberta.">
              <select value={vendedorId} onChange={(e) => setVendedorId(e.target.value)} className="campo">
                <option value="">Automático</option>
                {vendedoresDaFrente.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
              </select>
            </Campo>
          )}
          {!admin && frente && sessao && !sessao.frentes.includes(frente) && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">Você não atende {FRENTES[frente]}: o orçamento vai para a fila de quem atende.</p>
          )}
          <Campo rotulo="Observação" erro={erros.observacao}>
            <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={1000} className="campo min-h-24" placeholder="Área, cultura, prazo, forma de pagamento que o cliente comentou…" />
          </Campo>
          <button type="submit" disabled={salvando} className="btn-escuro w-full disabled:opacity-60">{salvando ? "Salvando…" : "Criar orçamento"}</button>
        </aside>
      </form>
    </>
  );
}
