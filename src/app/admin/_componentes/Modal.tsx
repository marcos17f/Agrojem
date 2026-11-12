"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

/**
 * Janela com formulário (proposta, fechar venda, perdido...). Usa o <dialog> nativo, como a confirmação do Painel:
 * foco preso dentro, Esc fecha, fundo escurecido.
 */
export function Modal({ titulo, aberto, aoFechar, aoEnviar, botao, perigo, ocupado, children }: {
  titulo: string;
  aberto: boolean;
  aoFechar: () => void;
  aoEnviar: (e: FormEvent) => void;
  botao: string;
  perigo?: boolean;
  ocupado?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (aberto && !ref.current?.open) ref.current?.showModal();
    if (!aberto && ref.current?.open) ref.current.close();
  }, [aberto]);

  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); aoFechar(); }} aria-label={titulo}
      className="m-auto w-[min(94vw,30rem)] rounded-3xl p-0 backdrop:bg-black/50">
      <form onSubmit={aoEnviar} noValidate className="space-y-4 p-6">
        <h2 className="text-lg font-extrabold">{titulo}</h2>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn bg-palha text-tinta hover:bg-areia" onClick={aoFechar}>Cancelar</button>
          <button type="submit" disabled={ocupado} className={`${perigo ? "btn bg-red-700 text-white hover:bg-red-800" : "btn-escuro"} disabled:opacity-60`}>
            {ocupado ? "Salvando…" : botao}
          </button>
        </div>
      </form>
    </dialog>
  );
}
