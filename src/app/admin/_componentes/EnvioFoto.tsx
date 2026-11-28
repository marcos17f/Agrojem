"use client";

import { useRef, useState } from "react";
import { api, mensagemDe } from "../_lib/api";
import { usePainel } from "./Painel";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
/** 4 MB para ficar abaixo do limite de 4,5 MB do proxy da Vercel. */
const MAXIMO = 4 * 1024 * 1024;

/**
 * Botão de enviar foto: confere tipo e tamanho antes (a API confere de novo pelo conteúdo do arquivo),
 * envia, e devolve a URL já convertida para WebP.
 */
export function EnvioFoto({ aoEnviar, rotulo = "Enviar foto", desativado = false }: { aoEnviar: (url: string) => void; rotulo?: string; desativado?: boolean }) {
  const { avisar } = usePainel();
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    if (!TIPOS.includes(arquivo.type)) return avisar("Envie uma foto JPG, PNG ou WebP.", "erro");
    if (arquivo.size > MAXIMO) return avisar("A foto passou de 4 MB. Diminua e tente de novo.", "erro");
    const dados = new FormData();
    dados.append("arquivo", arquivo);
    setEnviando(true);
    try {
      const { url } = await api<{ url: string }>("/admin/imagens", { metodo: "POST", arquivo: dados });
      aoEnviar(url);
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    } finally {
      setEnviando(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  return (
    <>
      <input ref={entrada} type="file" accept={TIPOS.join(",")} className="sr-only" onChange={(e) => escolher(e.target.files?.[0])} tabIndex={-1} aria-hidden="true" />
      <button type="button" className="btn bg-palha text-tinta hover:bg-areia" disabled={enviando || desativado} onClick={() => entrada.current?.click()}>
        {enviando ? "Enviando…" : rotulo}
      </button>
    </>
  );
}
