"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaPromocao, gerarSlug, type PromocaoForm } from "../_lib/esquemas";
import type { ProdutoAdmin, PromocaoAdmin } from "../_lib/tipos";
import { EnvioFoto } from "./EnvioFoto";
import { Bloco } from "./FormProduto";
import { Campo, Titulo, usePainel } from "./Painel";

const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Fortaleza" }); // AAAA-MM-DD no fuso da loja

const vazio = (): PromocaoForm => ({ slug: "", titulo: "", descricao: "", banner: "", condicao: "", inicio: hoje(), fim: hoje(), ativa: true, produtos: [] });

function daPromocao(p: PromocaoAdmin): PromocaoForm {
  return { slug: p.slug, titulo: p.titulo, descricao: p.descricao, banner: p.banner ?? "", condicao: p.condicao, inicio: p.inicio, fim: p.fim, ativa: p.ativa, produtos: p.produtos, versao: p.versao };
}

export function FormPromocao({ id }: { id?: string }) {
  const router = useRouter();
  const { avisar } = usePainel();
  const [form, setForm] = useState<PromocaoForm>(vazio);
  const [carregada, setCarregada] = useState(!id);
  const [produtos, setProdutos] = useState<ProdutoAdmin[]>([]);
  const [busca, setBusca] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    setErroCarga(null);
    api<ProdutoAdmin[]>("/admin/produtos?ativo=true").then(setProdutos).catch((e) => avisar(mensagemDe(e), "erro"));
    if (id) {
      api<PromocaoAdmin>(`/admin/promocoes/${id}`)
        .then((p) => { setForm(daPromocao(p)); setCarregada(true); })
        .catch((e) => {
          const msg = mensagemDe(e);
          setErroCarga(msg);
          avisar(msg, "erro");
        });
    }
  }, [id, avisar]);

  useEffect(() => { carregar(); }, [carregar]);

  const mudar = <K extends keyof PromocaoForm>(campo: K, valor: PromocaoForm[K]) => setForm((f) => ({ ...f, [campo]: valor }));
  const filtrados = useMemo(() => {
    const q = gerarSlug(busca);
    return produtos.filter((p) => !q || p.slug.includes(q) || gerarSlug(p.marca).includes(q));
  }, [produtos, busca]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const dados = esquemaPromocao.safeParse(form);
    if (!dados.success) {
      setErros(errosDe(dados.error));
      return avisar("Confira os campos destacados.", "erro");
    }
    setErros({});
    setSalvando(true);
    try {
      const salva = await api<PromocaoAdmin>(id ? `/admin/promocoes/${id}` : "/admin/promocoes", { metodo: id ? "PUT" : "POST", corpo: dados.data });
      avisar(salva.status === "vigente" ? "Promoção salva e no ar." : `Promoção salva (${salva.status}).`);
      if (!id) router.replace(`/admin/marketing/promocoes/${salva.id}/`);
      else setForm(daPromocao(salva)); // guarda a versão nova para o próximo salvar
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  if (!carregada) {
    if (erroCarga) {
      return (
        <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
            <Link href="/admin/marketing/promocoes/" className="btn bg-palha text-sm text-tinta hover:bg-areia">Voltar</Link>
          </div>
        </div>
      );
    }
    return <p className="text-tinta/60">Carregando…</p>;
  }

  return (
    <form onSubmit={salvar} noValidate className="max-w-4xl space-y-8">
      <Titulo titulo={id ? "Editar promoção" : "Nova promoção"}>
        <Link href="/admin/marketing/promocoes/" className="btn bg-palha text-tinta hover:bg-areia">Voltar</Link>
      </Titulo>

      <Bloco titulo="Oferta">
        <Campo rotulo="Título" erro={erros.titulo}>
          <input value={form.titulo} onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value, slug: id ? f.slug : gerarSlug(e.target.value) }))} className="campo" maxLength={120} />
        </Campo>
        <Campo rotulo="Condição" erro={erros.condicao} ajuda='Texto livre, ex.: "Kit com R$ 9.000 de desconto" ou "Frete grátis na região"'>
          <input value={form.condicao} onChange={(e) => mudar("condicao", e.target.value)} className="campo" maxLength={200} />
        </Campo>
        <Campo rotulo="Descrição" erro={erros.descricao}>
          <textarea value={form.descricao} onChange={(e) => mudar("descricao", e.target.value)} className="campo min-h-28" maxLength={1000} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo rotulo="Início" erro={erros.inicio}>
            <input type="date" value={form.inicio} onChange={(e) => mudar("inicio", e.target.value)} className="campo" />
          </Campo>
          <Campo rotulo="Fim (último dia)" erro={erros.fim}>
            <input type="date" value={form.fim} min={form.inicio} onChange={(e) => mudar("fim", e.target.value)} className="campo" />
          </Campo>
          <label className="flex items-center gap-3 self-end rounded-xl bg-areia px-4 py-3 text-sm font-bold">
            <input type="checkbox" checked={form.ativa} onChange={(e) => mudar("ativa", e.target.checked)} className="size-4 accent-folha" /> Ativa
          </label>
        </div>
        <Campo rotulo="Endereço" erro={erros.slug} ajuda={`/promocoes/#${form.slug || "…"}`}>
          <input value={form.slug} onChange={(e) => mudar("slug", e.target.value)} className="campo font-mono" />
        </Campo>
      </Bloco>

      <Bloco titulo="Banner">
        {form.banner && (
          <div className="relative aspect-[16/9] max-w-lg overflow-hidden rounded-2xl bg-areia">
            <Image src={form.banner} alt="Pré-visualização do banner" fill sizes="512px" className="object-cover" />
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <EnvioFoto rotulo={form.banner ? "Trocar banner" : "Enviar banner"} aoEnviar={(url) => mudar("banner", url)} />
          {form.banner && <button type="button" onClick={() => mudar("banner", "")} className="text-sm font-bold text-red-700">Remover banner</button>}
        </div>
        {erros.banner && <p className="text-xs font-semibold text-red-700">{erros.banner}</p>}
      </Bloco>

      <Bloco titulo={`Produtos vinculados (${form.produtos.length})`}>
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Filtrar produtos" className="campo" aria-label="Filtrar produtos" />
        <ul className="grid max-h-80 gap-1 overflow-y-auto sm:grid-cols-2">
          {filtrados.map((p) => (
            <li key={p.slug}>
              <label className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-areia">
                <input type="checkbox" className="size-4 accent-folha" checked={form.produtos.includes(p.slug)}
                  onChange={(e) => mudar("produtos", e.target.checked ? [...form.produtos, p.slug] : form.produtos.filter((s) => s !== p.slug))} />
                <span><span className="font-semibold">{p.nome}</span> <span className="text-tinta/55">· {p.marca}</span></span>
              </label>
            </li>
          ))}
        </ul>
        {erros.produtos && <p className="text-xs font-semibold text-red-700">{erros.produtos}</p>}
      </Bloco>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-mata/10 bg-areia/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Link href="/admin/marketing/promocoes/" className="btn bg-palha text-tinta hover:bg-white">Cancelar</Link>
        <button type="submit" className="btn-escuro" disabled={salvando}>{salvando ? "Salvando…" : id ? "Salvar alterações" : "Criar promoção"}</button>
      </div>
    </form>
  );
}
