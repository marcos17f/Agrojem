"use client";

import { useState } from "react";
import { Icone } from "./Icone";
import { dadosClique, linkSetor } from "@/lib/whatsapp";
import { useWhatsApp } from "./LojaProvider";

/** Botão flutuante que pergunta o setor antes de abrir o WhatsApp (o atendente já recebe o lead filtrado). */
export function BotaoWhatsFlutuante() {
  const [aberto, setAberto] = useState(false);
  const whatsapp = useWhatsApp();
  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {aberto && (
        <div className="animate-subir w-72 overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/25" role="dialog" aria-label="Escolha o setor">
          <div className="bg-mata px-5 py-4 text-white">
            <p className="font-bold">Fale com um especialista</p>
            <p className="text-xs text-white/70">Respondemos no horário comercial.</p>
          </div>
          <div className="flex flex-col p-2">
            <a href={linkSetor("drones", whatsapp)} {...dadosClique({ origem: "botao_flutuante", setor: "drones" })} target="_blank" rel="noopener" className="rounded-xl px-4 py-3 text-sm font-semibold hover:bg-areia">
              🚁 Drones, peças e assistência
            </a>
            <a href={linkSetor("irrigacao", whatsapp)} {...dadosClique({ origem: "botao_flutuante", setor: "irrigacao" })} target="_blank" rel="noopener" className="rounded-xl px-4 py-3 text-sm font-semibold hover:bg-areia">
              💧 Irrigação e projetos
            </a>
            <a href={linkSetor("geral", whatsapp)} {...dadosClique({ origem: "botao_flutuante", setor: "geral" })} target="_blank" rel="noopener" className="rounded-xl px-4 py-3 text-sm font-semibold hover:bg-areia">
              🌱 Insumos, eucalipto e outros
            </a>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-label="Atendimento pelo WhatsApp"
        className="animate-pulso grid size-15 place-items-center rounded-full bg-zap text-white shadow-xl transition hover:scale-105"
      >
        <Icone nome={aberto ? "fechar" : "zap"} className="size-8" />
      </button>
    </div>
  );
}
