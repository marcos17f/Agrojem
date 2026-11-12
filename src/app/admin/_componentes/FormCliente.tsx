"use client";

import { useState, type FormEvent } from "react";
import { Campo } from "./Painel";
import { ErroApi } from "../_lib/api";
import { errosDe, esquemaCliente, type ClienteForm } from "../_lib/esquemas";
import { CULTURAS, ORIGENS, type Cultura, type Origem, type Vendedor } from "../_lib/crm";

export const clienteVazio: ClienteForm = { nome: "", whatsapp: "", cidade: "", uf: "PI", fazendas: "", culturas: [], areaHa: undefined, origem: "BALCAO", aceitaPromocoes: false };

/**
 * Dados do cliente (cadastro e ficha). A API confere de novo: WhatsApp único, carteira e aceite com data e canal.
 * {@code vendedores} só aparece na criação para o administrador (na ficha, a carteira muda por transferência).
 */
export function FormCliente({ inicial, salvar, botao, vendedores }: {
  inicial: ClienteForm;
  salvar: (dados: ClienteForm) => Promise<void>;
  botao: string;
  vendedores?: Vendedor[];
}) {
  const [f, setF] = useState<ClienteForm>(inicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const dados = esquemaCliente.safeParse(f);
    if (!dados.success) return setErros(errosDe(dados.error));
    setErros({});
    setOcupado(true);
    try {
      await salvar(dados.data);
    } catch (err) {
      if (err instanceof ErroApi) setErros(err.campos);
    } finally {
      setOcupado(false);
    }
  }

  const alternarCultura = (c: Cultura) => setF((x) => ({ ...x, culturas: x.culturas.includes(c) ? x.culturas.filter((y) => y !== c) : [...x.culturas, c] }));

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Campo rotulo="Nome (produtor ou empresa)" erro={erros.nome}>
        <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} maxLength={120} className="campo" />
      </Campo>
      <Campo rotulo="WhatsApp com DDD" erro={erros.whatsapp}>
        <input value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} inputMode="tel" className="campo" placeholder="(89) 90000-0000" />
      </Campo>
      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <Campo rotulo="Cidade" erro={erros.cidade}>
          <input value={f.cidade} onChange={(e) => setF({ ...f, cidade: e.target.value })} maxLength={80} className="campo" />
        </Campo>
        <Campo rotulo="UF" erro={erros.uf}>
          <input value={f.uf} onChange={(e) => setF({ ...f, uf: e.target.value.toUpperCase().slice(0, 2) })} className="campo" />
        </Campo>
      </div>
      <Campo rotulo="Fazenda(s)" erro={erros.fazendas} ajuda="Opcional. Ex.: Faz. Boa Vista (Bom Jesus), Faz. Serra (Currais)">
        <input value={f.fazendas} onChange={(e) => setF({ ...f, fazendas: e.target.value })} maxLength={300} className="campo" />
      </Campo>
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-tinta/80">Culturas</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CULTURAS) as Cultura[]).map((c) => (
            <button key={c} type="button" aria-pressed={f.culturas.includes(c)} onClick={() => alternarCultura(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${f.culturas.includes(c) ? "bg-mata text-white" : "bg-areia text-tinta/75 hover:bg-palha"}`}>
              {CULTURAS[c]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Área aproximada (ha)" erro={erros.areaHa}>
          <input type="number" min={0} step={0.1} value={f.areaHa ?? ""} className="campo"
            onChange={(e) => setF({ ...f, areaHa: e.target.value === "" ? undefined : Number(e.target.value) })} />
        </Campo>
        <Campo rotulo="Como chegou" erro={erros.origem}>
          <select value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value as Origem })} className="campo">
            {(Object.keys(ORIGENS) as Origem[]).map((o) => <option key={o} value={o}>{ORIGENS[o]}</option>)}
          </select>
        </Campo>
      </div>
      {vendedores && (
        <Campo rotulo="Carteira (vendedor responsável)" erro={erros.vendedorId} ajuda="Sem dono: o próximo orçamento cai na fila da frente.">
          <select value={f.vendedorId ?? ""} onChange={(e) => setF({ ...f, vendedorId: e.target.value ? Number(e.target.value) : undefined })} className="campo">
            <option value="">Sem dono</option>
            {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
          </select>
        </Campo>
      )}
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={f.aceitaPromocoes} onChange={(e) => setF({ ...f, aceitaPromocoes: e.target.checked })} className="mt-0.5 size-4 shrink-0 accent-folha" />
        <span>O cliente <strong>pediu</strong> para receber promoções pelo WhatsApp. <span className="text-tinta/55">Marque só com a autorização dele (LGPD): fica registrado com data.</span></span>
      </label>
      <button type="submit" disabled={ocupado} className="btn-escuro w-full disabled:opacity-60">{ocupado ? "Salvando…" : botao}</button>
    </form>
  );
}
