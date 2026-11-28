"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { FormCliente, clienteVazio } from "../_componentes/FormCliente";
import { api, mensagemDe } from "../_lib/api";
import { ORIGENS, ehGestor, telefone, type ClienteResumo, type Vendedor } from "../_lib/crm";
import type { ClienteForm } from "../_lib/esquemas";

/** Lista de clientes. O vendedor recebe da API só a carteira dele e os sem dono. */
export default function ClientesAdmin() {
  const { sessao, avisar } = usePainel();
  const router = useRouter();
  const [lista, setLista] = useState<ClienteResumo[] | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [vendedor, setVendedor] = useState("");
  const [arquivados, setArquivados] = useState(false);
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [novo, setNovo] = useState(false);
  const admin = ehGestor(sessao?.perfil);
  const ctrlRef = useRef<AbortController | null>(null);

  const carregar = useCallback(() => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const q = new URLSearchParams();
    if (busca.trim()) q.set("busca", busca.trim());
    if (vendedor) q.set("vendedor", vendedor);
    if (arquivados) q.set("arquivados", "true");
    setErroCarga(null);
    api<ClienteResumo[]>(`/admin/crm/clientes?${q}`, { signal: ctrl.signal })
      .then((dados) => {
        if (!ctrl.signal.aborted) setLista(dados);
      })
      .catch((e) => {
        if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [busca, vendedor, arquivados, avisar]);

  useEffect(() => {
    const t = setTimeout(carregar, 300); // pausa enquanto digita
    return () => {
      clearTimeout(t);
      ctrlRef.current?.abort();
    };
  }, [carregar]);
  useEffect(() => { api<Vendedor[]>("/admin/crm/vendedores").then(setVendedores).catch(() => {}); }, []);

  async function criar(dados: ClienteForm) {
    try {
      const c = await api<{ id: number }>("/admin/crm/clientes", { metodo: "POST", corpo: dados });
      avisar("Cliente cadastrado.");
      router.push(`/admin/clientes/${c.id}/`);
    } catch (e) {
      avisar(mensagemDe(e), "erro");
      throw e;
    }
  }

  return (
    <>
      <Titulo titulo="Clientes" texto={admin ? "Todos os clientes da loja. Ninguém é apagado: cliente sai da lista quando é arquivado." : "Sua carteira e os clientes ainda sem vendedor."}>
        <button type="button" onClick={() => setNovo((v) => !v)} className="btn-escuro">{novo ? "Fechar cadastro" : "+ Novo cliente"}</button>
      </Titulo>
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, cidade ou WhatsApp" aria-label="Buscar cliente" className="campo !w-auto flex-1 !py-2" />
            <select aria-label="Filtrar por carteira" value={vendedor} onChange={(e) => setVendedor(e.target.value)} className="campo !w-auto !py-2 text-sm">
              <option value="">Todas as carteiras</option>
              <option value="-1">Sem dono</option>
              {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
            </select>
            {admin && (
              <label className="flex items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold ring-1 ring-mata/15">
                <input type="checkbox" checked={arquivados} onChange={(e) => setArquivados(e.target.checked)} className="size-4 accent-folha" /> Arquivados
              </label>
            )}
          </div>
          {lista === null ? (
            erroCarga ? (
              <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
                <p className="font-bold text-red-700">{erroCarga}</p>
                <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
              </div>
            ) : (
              <p className="text-tinta/60">Carregando…</p>
            )
          ) : lista.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-mata/20 p-10 text-center text-tinta/60">Nenhum cliente encontrado.</p>
          ) : (
            <ul className="space-y-2">
              {lista.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/clientes/${c.id}/`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-white p-4 ring-1 ring-mata/10 hover:ring-folha/40">
                    <span className="min-w-0 flex-1">
                      <span className="block font-extrabold">{c.nome}</span>
                      <span className="block text-xs text-tinta/60">{c.cidade}{c.uf ? ` – ${c.uf}` : ""} · {telefone(c.whatsapp)} · {ORIGENS[c.origem]}</span>
                    </span>
                    {c.aceitaPromocoes && <span className="rounded-full bg-broto/30 px-2.5 py-0.5 text-[11px] font-bold text-mata" title="Aceitou receber promoções">Promoções</span>}
                    <span className="rounded-full bg-areia px-3 py-1 text-xs font-bold">{c.vendedor ? c.vendedor.nome : "Sem dono"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        {novo && (
          <section className="h-fit rounded-3xl bg-white p-6 ring-1 ring-mata/10 lg:sticky lg:top-6">
            <p className="rotulo mb-4 text-folha">Novo cliente</p>
            <FormCliente inicial={clienteVazio} salvar={criar} botao="Cadastrar" vendedores={admin ? vendedores : undefined} />
            {!admin && <p className="mt-3 text-xs text-tinta/55">Quem cadastra fica com o cliente na carteira.</p>}
          </section>
        )}
      </div>
    </>
  );
}
