"use client";

import { sendGAEvent } from "@next/third-parties/google";
import type { CliqueWhatsApp } from "./whatsapp";

/** Escolha do visitante sobre cookies de análise (LGPD). Guardada no próprio navegador. */
export type Consentimento = "aceito" | "recusado";
const CHAVE = "agrojem_cookies";
export const EVENTO_CONSENTIMENTO = "agrojem:consentimento";

export function lerConsentimento(): Consentimento | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === "aceito" || v === "recusado" ? v : null;
  } catch {
    return null; // aba anônima/bloqueio de storage: trata como "ainda não escolheu"
  }
}

export function salvarConsentimento(v: Consentimento) {
  try {
    localStorage.setItem(CHAVE, v);
  } catch {
    /* sem storage: vale só para esta visita */
  }
  window.dispatchEvent(new CustomEvent(EVENTO_CONSENTIMENTO, { detail: v }));
}

export function reabrirConsentimento() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* sem storage */
  }
  window.dispatchEvent(new CustomEvent(EVENTO_CONSENTIMENTO, { detail: null }));
}

/**
 * Evento whatsapp_click em dois lugares:
 * 1) contagem própria na API (sem cookie e sem dado pessoal, por isso não depende do consentimento);
 * 2) GA4, só se o visitante aceitou os cookies (o script do GA nem é carregado antes disso).
 */
export function registrarClique(clique: CliqueWhatsApp) {
  fetch("/api/v1/eventos/clique-whatsapp/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clique),
    keepalive: true, // o envio continua mesmo com a aba indo para o WhatsApp
  }).catch(() => {});
  if (lerConsentimento() === "aceito" && "dataLayer" in window) {
    sendGAEvent("event", "whatsapp_click", { origem: clique.origem, setor: clique.setor, produto: clique.produtos?.join(",") });
  }
}
