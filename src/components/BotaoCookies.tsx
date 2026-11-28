"use client";

import { reabrirConsentimento } from "@/lib/metricas";

/** Permite ao visitante rever sua escolha de cookies (LGPD) a qualquer momento pelo rodapé ou pela página de privacidade. */
export function BotaoCookies({ className = "underline hover:text-white" }: { className?: string }) {
  return (
    <button type="button" onClick={reabrirConsentimento} className={className}>
      Preferências de cookies
    </button>
  );
}
