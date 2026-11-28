"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Icone } from "./Icone";
import { useOrcamento } from "./OrcamentoProvider";
import { linkWhatsApp } from "@/lib/whatsapp";
import { registrarClique } from "@/lib/metricas";
import { useWhatsApp } from "./LojaProvider";

type PedidoRegistrado = { numero?: number; recusados: string[] };

/**
 * Registra o pedido na API (vira orçamento no painel) e devolve o número. Se a API falhar ou demorar mais de 4 s,
 * devolve null: o WhatsApp abre do mesmo jeito, sem número (a loja não perde a venda).
 */
async function registrarPedido(corpo: object): Promise<PedidoRegistrado | null> {
  try {
    const r = await fetch("/api/v1/orcamentos/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(4000),
    });
    return r.ok ? ((await r.json()) as PedidoRegistrado) : null;
  } catch {
    return null;
  }
}

export function ListaOrcamento() {
  const { itens, alterarQtd, remover, limpar, total } = useOrcamento();
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const whatsapp = useWhatsApp();

  // Acorda a API (Render) em background enquanto o visitante preenche os dados, evitando timeout de 4 s no envio.
  useEffect(() => {
    if (itens.length === 0) return;
    const ctrl = new AbortController();
    fetch("/api/saude/", { cache: "no-store", signal: ctrl.signal }).catch(() => {});
    return () => ctrl.abort();
  }, [itens.length]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const d = new FormData(e.currentTarget);
    const nome = String(d.get("nome") ?? "").trim();
    const cidade = String(d.get("cidade") ?? "").trim();
    const fone = String(d.get("whatsapp") ?? "").trim();
    const obs = String(d.get("obs") ?? "").trim();
    if (!nome || !cidade) return setErro("Informe seu nome e sua cidade para a equipe já calcular o frete.");
    if (!/^\d{10,13}$/.test(fone.replace(/\D/g, ""))) return setErro("Informe seu WhatsApp com DDD, para a equipe responder.");
    setErro("");
    setAviso("");
    // a aba abre já no clique: aberta depois de esperar a API, o navegador bloquearia como pop-up
    const aba = window.open("about:blank", "_blank");
    if (aba) aba.opener = null;
    setEnviando(true);
    const pedido = await registrarPedido({
      nome, cidade, whatsapp: fone, observacao: obs, aceitaPromocoes: d.get("promocoes") === "sim",
      empresa: String(d.get("empresa") ?? ""), itens: itens.map((i) => ({ slug: i.slug, quantidade: i.qtd })),
    });
    setEnviando(false);
    const recusados = pedido?.recusados ?? [];
    const enviados = itens.filter((i) => !recusados.includes(i.slug));
    if (enviados.length === 0) {
      aba?.close();
      setErro("Os produtos da sua lista saíram do catálogo. Adicione outro item para enviar o orçamento.");
      return;
    }
    const linhas = [
      pedido?.numero ? `*Pedido de orçamento nº ${pedido.numero}* 🧾` : `*Pedido de orçamento pelo site* 🧾`,
      ``,
      ...enviados.map((i) => `• ${i.qtd}x ${i.nome}`),
      ``,
      `*Nome:* ${nome}`,
      `*Cidade:* ${cidade}`,
      ...(obs ? [`*Obs.:* ${obs}`] : []),
    ];
    registrarClique({ origem: "orcamento", produtos: enviados.map((i) => i.slug) });
    if (recusados.length > 0) {
      const nomes = itens.filter((i) => recusados.includes(i.slug)).map((i) => i.nome).join(", ");
      setAviso(`${nomes} saiu do catálogo e ficou fora do pedido.`);
    } else if (pedido?.numero) {
      setAviso(`Pedido nº ${pedido.numero} registrado. É só enviar a mensagem no WhatsApp.`);
    }
    const link = linkWhatsApp(linhas.join("\n"), whatsapp);
    if (aba) aba.location.href = link;
    else window.location.href = link; // pop-up bloqueado: abre na mesma aba
  }

  if (itens.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-mata/20 bg-white p-12 text-center">
        <Icone nome="lista" className="mx-auto size-12 text-folha" />
        <h2 className="mt-4 text-xl font-extrabold">Seu orçamento está vazio</h2>
        <p className="mt-2 text-tinta/65">Navegue pelo catálogo e toque em “Adicionar ao orçamento”.</p>
        <Link href="/produtos/" className="btn-escuro mt-6">Ver produtos <Icone nome="seta" className="size-4" /></Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{total} {total === 1 ? "item" : "itens"}</h2>
          <button type="button" onClick={limpar} className="text-sm font-semibold text-red-700 hover:underline">Limpar lista</button>
        </div>
        <ul className="divide-y divide-mata/10 rounded-3xl bg-white ring-1 ring-mata/10">
          {itens.map((i) => (
            <li key={i.slug} className="flex flex-wrap items-center gap-4 p-5">
              <Link href={`/produtos/${i.slug}/`} className="min-w-0 flex-1 font-bold hover:text-folha">{i.nome}</Link>
              <div className="flex items-center rounded-full ring-1 ring-mata/15">
                <button type="button" onClick={() => alterarQtd(i.slug, i.qtd - 1)} className="grid size-9 place-items-center rounded-full text-lg hover:bg-areia" aria-label={`Diminuir ${i.nome}`}>−</button>
                <input
                  type="number"
                  min={1}
                  value={i.qtd}
                  onChange={(e) => alterarQtd(i.slug, Number(e.target.value) || 1)}
                  className="w-12 bg-transparent text-center font-bold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label={`Quantidade de ${i.nome}`}
                />
                <button type="button" onClick={() => alterarQtd(i.slug, i.qtd + 1)} className="grid size-9 place-items-center rounded-full text-lg hover:bg-areia" aria-label={`Aumentar ${i.nome}`}>+</button>
              </div>
              <button type="button" onClick={() => remover(i.slug)} className="grid size-9 place-items-center rounded-full text-tinta/50 hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${i.nome}`}>
                <Icone nome="fechar" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <Link href="/produtos/" className="inline-flex items-center gap-1 text-sm font-bold text-folha hover:underline">+ Adicionar mais produtos</Link>
      </div>

      <form onSubmit={enviar} noValidate className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-xl shadow-mata/10 lg:sticky lg:top-28">
        <h2 className="text-lg font-extrabold">Seus dados</h2>
        <label className="block space-y-1.5 text-sm font-semibold">Nome *<input name="nome" className="campo" autoComplete="name" /></label>
        <label className="block space-y-1.5 text-sm font-semibold">WhatsApp com DDD *<input name="whatsapp" type="tel" inputMode="tel" className="campo" autoComplete="tel" placeholder="(89) 90000-0000" /></label>
        <label className="block space-y-1.5 text-sm font-semibold">Cidade *<input name="cidade" className="campo" placeholder="Ex.: Bom Jesus – PI" /></label>
        <label className="block space-y-1.5 text-sm font-semibold">Observações<textarea name="obs" rows={3} className="campo resize-none" placeholder="Modelo do seu drone, bitola, prazo…" /></label>
        {/* anti-robô: invisível para pessoas e leitores de tela; robô que preenche não é registrado */}
        <input name="empresa" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="promocoes" value="sim" className="mt-0.5 size-4 shrink-0 accent-folha" />
          <span>Quero receber promoções pelo WhatsApp. Posso sair quando quiser.</span>
        </label>
        <p className="text-xs text-tinta/55">Usamos seu nome, WhatsApp e cidade só para responder este orçamento.</p>
        {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
        {aviso && <p role="status" className="rounded-xl bg-broto/25 px-4 py-3 text-sm font-semibold text-mata">{aviso}</p>}
        <button type="submit" disabled={enviando} className="btn-zap w-full !py-4 text-base disabled:opacity-70"><Icone nome="zap" className="size-5" /> {enviando ? "Registrando…" : "Enviar orçamento"}</button>
      </form>
    </div>
  );
}
