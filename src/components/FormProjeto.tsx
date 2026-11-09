"use client";

import { useState, type FormEvent } from "react";
import { Icone } from "./Icone";
import { linkWhatsApp } from "@/lib/whatsapp";
import { registrarClique } from "@/lib/metricas";
import { useWhatsApp } from "./LojaProvider";

type Interesse = "irrigacao" | "drone" | "ambos";

const opcoes: { valor: Interesse; rotulo: string; desc: string }[] = [
  { valor: "irrigacao", rotulo: "Projeto de irrigação", desc: "Lavoura, pastagem, gado ou gramado" },
  { valor: "drone", rotulo: "Drone agrícola", desc: "Compra, demonstração ou serviço" },
  { valor: "ambos", rotulo: "Os dois", desc: "Quero uma solução completa" },
];

/**
 * Formulário de qualificação do lead. Não tem backend: monta uma mensagem organizada
 * e abre o WhatsApp — o vendedor já recebe área, cultura e cidade sem precisar perguntar.
 */
export function FormProjeto({ inicial = "irrigacao" }: { inicial?: Interesse }) {
  const [interesse, setInteresse] = useState<Interesse>(inicial);
  const [erro, setErro] = useState("");
  const whatsapp = useWhatsApp();

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const v = (k: string) => String(d.get(k) ?? "").trim();
    if (!v("nome") || !v("cidade")) {
      setErro("Preencha pelo menos seu nome e a cidade da propriedade.");
      return;
    }
    setErro("");
    const rotulo = opcoes.find((o) => o.valor === interesse)?.rotulo ?? interesse;
    const linhas = [
      `*Solicitação de projeto pelo site* 🌱`,
      ``,
      `*Interesse:* ${rotulo}`,
      `*Nome:* ${v("nome")}`,
      `*Cidade/propriedade:* ${v("cidade")}`,
      v("area") && `*Área:* ${v("area")} ha`,
      v("cultura") && `*Cultura/uso:* ${v("cultura")}`,
      interesse !== "drone" && v("agua") && `*Fonte de água:* ${v("agua")}`,
      v("obs") && `*Observações:* ${v("obs")}`,
    ].filter(Boolean);
    registrarClique({ origem: "form_projeto", setor: interesse === "irrigacao" ? "irrigacao" : interesse === "drone" ? "drones" : "geral" });
    window.open(linkWhatsApp(linhas.join("\n"), whatsapp), "_blank", "noopener");
  }

  return (
    <form onSubmit={enviar} className="space-y-5 rounded-3xl bg-white p-6 shadow-xl shadow-mata/10 sm:p-8" noValidate>
      <fieldset>
        <legend className="mb-3 text-sm font-bold">O que você precisa?</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {opcoes.map((o) => (
            <label
              key={o.valor}
              className={`cursor-pointer rounded-2xl border-2 p-4 transition ${
                interesse === o.valor ? "border-folha bg-broto/15" : "border-mata/10 hover:border-mata/30"
              }`}
            >
              <input type="radio" name="interesse" value={o.valor} checked={interesse === o.valor} onChange={() => setInteresse(o.valor)} className="sr-only" />
              <span className="block text-sm font-extrabold">{o.rotulo}</span>
              <span className="block text-xs text-tinta/60">{o.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-semibold">
          Seu nome *
          <input name="nome" className="campo" autoComplete="name" required />
        </label>
        <label className="space-y-1.5 text-sm font-semibold">
          Cidade / fazenda *
          <input name="cidade" className="campo" placeholder="Ex.: Bom Jesus – Faz. Boa Vista" required />
        </label>
        <label className="space-y-1.5 text-sm font-semibold">
          Área aproximada (hectares)
          <input name="area" className="campo" inputMode="decimal" placeholder="Ex.: 120" />
        </label>
        <label className="space-y-1.5 text-sm font-semibold">
          Cultura ou uso
          <select name="cultura" className="campo" defaultValue="">
            <option value="">Selecione</option>
            <option>Soja</option><option>Milho</option><option>Algodão</option><option>Feijão</option>
            <option>Fruticultura</option><option>Hortaliças</option><option>Pastagem / gado</option>
            <option>Gramado / paisagismo</option><option>Outra</option>
          </select>
        </label>
        {interesse !== "drone" && (
          <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">
            Fonte de água
            <select name="agua" className="campo" defaultValue="">
              <option value="">Selecione</option>
              <option>Poço tubular</option><option>Rio / riacho</option><option>Barragem / açude</option>
              <option>Rede / caixa d&apos;água</option><option>Ainda não sei</option>
            </select>
          </label>
        )}
        <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">
          Observações
          <textarea name="obs" rows={3} className="campo resize-none" placeholder="Conte o que você imagina para a sua propriedade" />
        </label>
      </div>

      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}

      <button type="submit" className="btn-zap w-full !py-4 text-base">
        <Icone nome="zap" className="size-5" /> Enviar pelo WhatsApp
      </button>
      <p className="text-center text-xs text-tinta/50">Seus dados vão direto para a nossa equipe no WhatsApp. Nada fica salvo no site.</p>
    </form>
  );
}
