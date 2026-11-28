"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaProduto, gerarSlug, ICONES, type ProdutoForm } from "../_lib/esquemas";
import type { CategoriaAdmin, ProdutoAdmin } from "../_lib/tipos";
import { FotosProduto } from "./FotosProduto";
import { Campo, Titulo, usePainel } from "./Painel";

const vazio: ProdutoForm = {
  slug: "", nome: "", categoria: "", divisao: "agrojem", marca: "", resumo: "", descricao: "",
  destaques: [], especificacoes: [], icone: "folha", selo: "", metaTitulo: "", metaDescricao: "", fotos: [], destaque: false,
};

function doProduto(p: ProdutoAdmin): ProdutoForm {
  return {
    slug: p.slug, nome: p.nome, categoria: p.categoria, divisao: p.divisao, marca: p.marca, resumo: p.resumo, descricao: p.descricao,
    destaques: p.destaques, especificacoes: p.especificacoes ?? [], icone: p.icone, selo: p.selo ?? "",
    metaTitulo: p.metaTitulo ?? "", metaDescricao: p.metaDescricao ?? "", fotos: p.fotos, destaque: p.destaque, versao: p.versao,
  };
}

/** Cadastro e edição de produto (mesmos campos do tipo Produto do site). `id` ausente = produto novo. */
export function FormProduto({ id }: { id?: string }) {
  const router = useRouter();
  const { avisar } = usePainel();
  const [form, setForm] = useState<ProdutoForm>(vazio);
  const [original, setOriginal] = useState<ProdutoAdmin | null>(null);
  const [slugManual, setSlugManual] = useState(false);
  const [categorias, setCategorias] = useState<CategoriaAdmin[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    setErroCarga(null);
    api<CategoriaAdmin[]>("/admin/categorias").then(setCategorias).catch((e) => avisar(mensagemDe(e), "erro"));
    if (id) {
      api<ProdutoAdmin>(`/admin/produtos/${id}`)
        .then((p) => { setOriginal(p); setForm(doProduto(p)); setSlugManual(true); })
        .catch((e) => {
          const msg = mensagemDe(e);
          setErroCarga(msg);
          avisar(msg, "erro");
        });
    }
  }, [id, avisar]);

  useEffect(() => { carregar(); }, [carregar]);

  const mudar = <K extends keyof ProdutoForm>(campo: K, valor: ProdutoForm[K]) => setForm((f) => ({ ...f, [campo]: valor }));

  function mudarNome(nome: string) {
    setForm((f) => ({ ...f, nome, slug: slugManual ? f.slug : gerarSlug(nome) }));
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    // linhas vazias dos destaques não contam
    const dados = esquemaProduto.safeParse({ ...form, destaques: form.destaques.map((d) => d.trim()).filter(Boolean) });
    if (!dados.success) {
      setErros(errosDe(dados.error));
      avisar("Confira os campos destacados.", "erro");
      return;
    }
    setErros({});
    setSalvando(true);
    try {
      const salvo = await api<ProdutoAdmin>(id ? `/admin/produtos/${id}` : "/admin/produtos", { metodo: id ? "PUT" : "POST", corpo: dados.data });
      avisar(id ? "Produto salvo. O site atualiza em instantes." : "Produto criado e publicado no site.");
      if (!id) router.replace(`/admin/produtos/${salvo.id}/`);
      else { setOriginal(salvo); setForm(doProduto(salvo)); }
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  if (id && !original) {
    if (erroCarga) {
      return (
        <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
            <Link href="/admin/produtos/" className="btn bg-palha text-sm text-tinta hover:bg-areia">Voltar</Link>
          </div>
        </div>
      );
    }
    return <p className="text-tinta/60">Carregando…</p>;
  }

  return (
    <form onSubmit={salvar} noValidate className="max-w-4xl space-y-8">
      <Titulo titulo={id ? "Editar produto" : "Novo produto"} texto={original && !original.ativo ? "Este produto está desativado: não aparece no site." : undefined}>
        {original?.ativo && <Link href={`/produtos/${original.slug}/`} target="_blank" className="btn bg-palha text-tinta hover:bg-areia">Ver no site</Link>}
        <Link href="/admin/produtos/" className="btn bg-palha text-tinta hover:bg-areia">Voltar</Link>
      </Titulo>

      <Bloco titulo="Informações principais">
        <Campo rotulo="Nome" erro={erros.nome}>
          <input value={form.nome} onChange={(e) => mudarNome(e.target.value)} className="campo" maxLength={120} />
        </Campo>
        <Campo rotulo="Endereço da página" erro={erros.slug} ajuda={`agrojemmultigraos.com.br/produtos/${form.slug || "…"}/ — gerado pelo nome; mude só se precisar.`}>
          <input value={form.slug} onChange={(e) => { setSlugManual(true); mudar("slug", e.target.value); }} className="campo font-mono" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo rotulo="Categoria" erro={erros.categoria}>
            <select value={form.categoria} onChange={(e) => mudar("categoria", e.target.value)} className="campo">
              <option value="">Escolha…</option>
              {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Divisão (cor do card)" erro={erros.divisao}>
            <select value={form.divisao} onChange={(e) => mudar("divisao", e.target.value as ProdutoForm["divisao"])} className="campo">
              <option value="agrojem">Agrojem (verde)</option>
              <option value="multigraos">Multigrãos (azul)</option>
            </select>
          </Campo>
          <Campo rotulo="Marca" erro={erros.marca}>
            <input value={form.marca} onChange={(e) => mudar("marca", e.target.value)} className="campo" maxLength={80} />
          </Campo>
        </div>
        <Campo rotulo="Resumo (aparece no card)" erro={erros.resumo} ajuda={`${form.resumo.length}/400`}>
          <textarea value={form.resumo} onChange={(e) => mudar("resumo", e.target.value)} className="campo min-h-20" maxLength={400} />
        </Campo>
        <Campo rotulo="Descrição completa" erro={erros.descricao}>
          <textarea value={form.descricao} onChange={(e) => mudar("descricao", e.target.value)} className="campo min-h-36" maxLength={5000} />
        </Campo>
      </Bloco>

      <Bloco titulo="Fotos">
        <FotosProduto fotos={form.fotos} mudar={(f) => mudar("fotos", f)} erros={erros} nomeProduto={form.nome} />
      </Bloco>

      <Bloco titulo="Destaques e especificações">
        <Campo rotulo="Destaques (um por linha, até 10)" erro={erros.destaques ?? Object.entries(erros).find(([k]) => k.startsWith("destaques."))?.[1]}>
          <textarea value={form.destaques.join("\n")} onChange={(e) => mudar("destaques", e.target.value.split("\n"))}
            className="campo min-h-28" placeholder={"Treinamento incluso\nAssistência em Bom Jesus"} />
        </Campo>
        <div className="space-y-2">
          <p className="text-sm font-bold text-tinta/80">Especificações (ex.: Tanque · 40 L)</p>
          {form.especificacoes.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input value={s.rotulo} onChange={(e) => mudar("especificacoes", form.especificacoes.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x)))} className="campo !py-2" placeholder="Rótulo" aria-label={`Rótulo ${i + 1}`} />
              <input value={s.valor} onChange={(e) => mudar("especificacoes", form.especificacoes.map((x, j) => (j === i ? { ...x, valor: e.target.value } : x)))} className="campo !py-2" placeholder="Valor" aria-label={`Valor ${i + 1}`} />
              <button type="button" className="rounded-full px-3 text-sm font-bold text-red-700" onClick={() => mudar("especificacoes", form.especificacoes.filter((_, j) => j !== i))} aria-label={`Remover especificação ${i + 1}`}>✕</button>
            </div>
          ))}
          {Object.entries(erros).filter(([k]) => k.startsWith("especificacoes")).slice(0, 1).map(([k, m]) => <p key={k} className="text-xs font-semibold text-red-700">{m}</p>)}
          <button type="button" className="text-sm font-bold text-folha hover:underline" disabled={form.especificacoes.length >= 20}
            onClick={() => mudar("especificacoes", [...form.especificacoes, { rotulo: "", valor: "" }])}>+ Adicionar especificação</button>
        </div>
      </Bloco>

      <Bloco titulo="Aparência e SEO">
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo rotulo="Ícone (quando não há foto)" erro={erros.icone}>
            <select value={form.icone} onChange={(e) => mudar("icone", e.target.value as ProdutoForm["icone"])} className="campo">
              {ICONES.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Selo (opcional)" erro={erros.selo} ajuda="Ex.: Lançamento, Mais vendido">
            <input value={form.selo} onChange={(e) => mudar("selo", e.target.value)} className="campo" maxLength={40} />
          </Campo>
          <label className="flex items-center gap-3 self-end rounded-xl bg-areia px-4 py-3 text-sm font-bold">
            <input type="checkbox" checked={form.destaque} onChange={(e) => mudar("destaque", e.target.checked)} className="size-4 accent-folha" /> Produto em destaque
          </label>
        </div>
        <Campo rotulo="Título no Google (opcional)" erro={erros.metaTitulo} ajuda={`${form.metaTitulo.length}/70 — vazio = "${form.nome || "Nome"} em Bom Jesus (PI)"`}>
          <input value={form.metaTitulo} onChange={(e) => mudar("metaTitulo", e.target.value)} className="campo" maxLength={70} />
        </Campo>
        <Campo rotulo="Descrição no Google (opcional)" erro={erros.metaDescricao} ajuda={`${form.metaDescricao.length}/170 — vazio = resumo + marca`}>
          <textarea value={form.metaDescricao} onChange={(e) => mudar("metaDescricao", e.target.value)} className="campo min-h-20" maxLength={170} />
        </Campo>
      </Bloco>

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-mata/10 bg-areia/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Link href="/admin/produtos/" className="btn bg-palha text-tinta hover:bg-white">Cancelar</Link>
        <button type="submit" className="btn-escuro" disabled={salvando}>{salvando ? "Salvando…" : id ? "Salvar alterações" : "Criar produto"}</button>
      </div>
    </form>
  );
}

export function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-mata/10 sm:p-7">
      <legend className="rotulo float-left mb-2 w-full text-folha">{titulo}</legend>
      {/* clear-both: sem isso o 1º grid/flex fica espremido ao lado da legenda flutuante */}
      <div className="clear-both space-y-4">{children}</div>
    </fieldset>
  );
}
