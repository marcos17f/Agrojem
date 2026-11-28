"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bloco } from "../_componentes/FormProduto";
import { Campo, Titulo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaLoja, type LojaForm } from "../_lib/esquemas";
import type { LojaAdmin } from "../_lib/tipos";

/** Dados que aparecem no rodapé, contato, JSON-LD da loja e em todos os botões de WhatsApp. Só ADMIN. */
export default function LojaAdminPage() {
  const { avisar, sessao } = usePainel();
  const [form, setForm] = useState<LojaForm | null>(null);
  const [cidades, setCidades] = useState("");
  const [latStr, setLatStr] = useState("");
  const [lngStr, setLngStr] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    setErroCarga(null);
    api<LojaAdmin>("/admin/loja")
      .then((l) => {
        setForm(l);
        setCidades(l.regiaoAtendida.join("\n"));
        setLatStr(String(l.geo.lat));
        setLngStr(String(l.geo.lng));
      })
      .catch((e) => {
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [avisar]);

  useEffect(() => { carregar(); }, [carregar]);

  if (sessao && sessao.perfil !== "ADMIN") return <p className="text-tinta/60">Só administradores alteram os dados da loja.</p>;
  if (!form) {
    if (erroCarga) {
      return (
        <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <button type="button" onClick={carregar} className="btn-escuro text-sm">Tentar novamente</button>
        </div>
      );
    }
    return <p className="text-tinta/60">Carregando…</p>;
  }

  const mudar = (f: (l: LojaForm) => LojaForm) => setForm((l) => (l ? f(l) : l));
  const end = form.endereco;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const lat = latStr.trim() === "" ? NaN : Number(latStr);
    const lng = lngStr.trim() === "" ? NaN : Number(lngStr);
    const dados = esquemaLoja.safeParse({
      ...form,
      geo: { lat, lng },
      regiaoAtendida: cidades.split("\n").map((c) => c.trim()).filter(Boolean),
    });
    if (!dados.success) {
      setErros(errosDe(dados.error));
      return avisar("Confira os campos destacados.", "erro");
    }
    setErros({});
    setSalvando(true);
    try {
      const salva = await api<LojaAdmin>("/admin/loja", { metodo: "PUT", corpo: dados.data });
      setForm(salva); // guarda a versão nova
      setCidades(salva.regiaoAtendida.join("\n"));
      setLatStr(String(salva.geo.lat));
      setLngStr(String(salva.geo.lng));
      avisar("Dados da loja salvos. O site atualiza em instantes.");
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
      avisar(mensagemDe(err), "erro");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar} noValidate className="max-w-3xl space-y-8">
      <Titulo titulo="Dados da loja" texto="Aparecem no rodapé, na página de contato, no Google e em todos os botões de WhatsApp do site." />

      <Bloco titulo="WhatsApp">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Número (só dígitos, com 55 e DDD)" erro={erros.whatsapp} ajuda="Ex.: 5589981350004">
            <input value={form.whatsapp} onChange={(e) => mudar((l) => ({ ...l, whatsapp: e.target.value.replace(/\D/g, "") }))} className="campo font-mono" inputMode="numeric" />
          </Campo>
          <Campo rotulo="Como aparece no site" erro={erros.telefoneExibicao} ajuda="Ex.: (89) 98135-0004">
            <input value={form.telefoneExibicao} onChange={(e) => mudar((l) => ({ ...l, telefoneExibicao: e.target.value }))} className="campo" />
          </Campo>
        </div>
      </Bloco>

      <Bloco titulo="Endereço">
        <Campo rotulo="Rua e número" erro={erros["endereco.rua"]}>
          <input value={end.rua} onChange={(e) => mudar((l) => ({ ...l, endereco: { ...l.endereco, rua: e.target.value } }))} className="campo" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_5rem_8rem]">
          <Campo rotulo="Bairro" erro={erros["endereco.bairro"]}>
            <input value={end.bairro} onChange={(e) => mudar((l) => ({ ...l, endereco: { ...l.endereco, bairro: e.target.value } }))} className="campo" />
          </Campo>
          <Campo rotulo="Cidade" erro={erros["endereco.cidade"]}>
            <input value={end.cidade} onChange={(e) => mudar((l) => ({ ...l, endereco: { ...l.endereco, cidade: e.target.value } }))} className="campo" />
          </Campo>
          <Campo rotulo="UF" erro={erros["endereco.uf"]}>
            <input value={end.uf} maxLength={2} onChange={(e) => mudar((l) => ({ ...l, endereco: { ...l.endereco, uf: e.target.value.toUpperCase() } }))} className="campo" />
          </Campo>
          <Campo rotulo="CEP" erro={erros["endereco.cep"]}>
            <input value={end.cep} onChange={(e) => mudar((l) => ({ ...l, endereco: { ...l.endereco, cep: e.target.value } }))} className="campo" />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Latitude" erro={erros["geo.lat"]} ajuda="No Google Maps: clique com o botão direito no ponto da loja e copie os números.">
            <input type="number" step="any" value={latStr} onChange={(e) => setLatStr(e.target.value)} className="campo" />
          </Campo>
          <Campo rotulo="Longitude" erro={erros["geo.lng"]}>
            <input type="number" step="any" value={lngStr} onChange={(e) => setLngStr(e.target.value)} className="campo" />
          </Campo>
        </div>
      </Bloco>

      <Bloco titulo="Horário de atendimento">
        {form.horario.map((h, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <input value={h.dias} aria-label={`Dias ${i + 1}`} placeholder="Segunda a sexta" className="campo !py-2"
              onChange={(e) => mudar((l) => ({ ...l, horario: l.horario.map((x, j) => (j === i ? { ...x, dias: e.target.value } : x)) }))} />
            <input value={h.horas} aria-label={`Horário ${i + 1}`} placeholder="07:30 – 18:00" className="campo !py-2"
              onChange={(e) => mudar((l) => ({ ...l, horario: l.horario.map((x, j) => (j === i ? { ...x, horas: e.target.value } : x)) }))} />
            <button type="button" aria-label={`Remover horário ${i + 1}`} className="px-3 font-bold text-red-700" onClick={() => mudar((l) => ({ ...l, horario: l.horario.filter((_, j) => j !== i) }))}>✕</button>
          </div>
        ))}
        {(erros.horario ?? Object.entries(erros).find(([k]) => k.startsWith("horario."))?.[1]) && (
          <p className="text-xs font-semibold text-red-700">{erros.horario ?? Object.entries(erros).find(([k]) => k.startsWith("horario."))?.[1]}</p>
        )}
        <button type="button" className="text-sm font-bold text-folha hover:underline" disabled={form.horario.length >= 7}
          onClick={() => mudar((l) => ({ ...l, horario: [...l.horario, { dias: "", horas: "" }] }))}>+ Adicionar horário</button>
      </Bloco>

      <Bloco titulo="Região atendida e Instagram">
        <Campo rotulo="Cidades atendidas (uma por linha)" erro={erros.regiaoAtendida ?? Object.entries(erros).find(([k]) => k.startsWith("regiaoAtendida."))?.[1]}>
          <textarea value={cidades} onChange={(e) => setCidades(e.target.value)} className="campo min-h-36" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Instagram Agrojem" erro={erros["instagram.agrojem"]}>
            <input value={form.instagram.agrojem} onChange={(e) => mudar((l) => ({ ...l, instagram: { ...l.instagram, agrojem: e.target.value } }))} className="campo" />
          </Campo>
          <Campo rotulo="Instagram Multigrãos" erro={erros["instagram.multigraos"]}>
            <input value={form.instagram.multigraos} onChange={(e) => mudar((l) => ({ ...l, instagram: { ...l.instagram, multigraos: e.target.value } }))} className="campo" />
          </Campo>
        </div>
      </Bloco>

      <div className="sticky bottom-0 -mx-4 flex justify-end border-t border-mata/10 bg-areia/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <button type="submit" className="btn-escuro" disabled={salvando}>{salvando ? "Salvando…" : "Salvar dados da loja"}</button>
      </div>
    </form>
  );
}
