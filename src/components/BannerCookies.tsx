"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { EVENTO_CONSENTIMENTO, lerConsentimento, salvarConsentimento, type Consentimento } from "@/lib/metricas";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/**
 * Banner LGPD + GA4. O Google Analytics só é carregado depois do "Aceitar"; "Recusar" fica salvo e o banner não volta.
 * Começa escondido e só decide no navegador (o HTML estático é igual para todo mundo).
 */
export function BannerCookies() {
  const [escolha, setEscolha] = useState<Consentimento | null | "carregando">("carregando");
  const noPainel = usePathname().startsWith("/admin");

  useEffect(() => {
    setEscolha(lerConsentimento());
    const ouvir = (e: Event) => setEscolha((e as CustomEvent<Consentimento | null>).detail);
    window.addEventListener(EVENTO_CONSENTIMENTO, ouvir);
    return () => window.removeEventListener(EVENTO_CONSENTIMENTO, ouvir);
  }, []);

  return (
    <>
      {escolha === "aceito" && GA_ID && !GA_ID.startsWith("PENDENTE") && !noPainel && <GoogleAnalytics gaId={GA_ID} />}
      {escolha === null && !noPainel && (
        <div role="region" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl rounded-3xl bg-mata p-5 text-sm text-white shadow-2xl shadow-black/30 sm:bottom-6">
          <p>
            Usamos cookies do Google Analytics para entender quais páginas e produtos interessam mais e melhorar o site.
            Eles só são ativados se você aceitar. Seu orçamento continua salvo só no seu aparelho.{" "}
            <Link href="/privacidade/" className="font-semibold text-broto underline hover:text-white">
              Política de privacidade
            </Link>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-broto !py-2.5" onClick={() => salvarConsentimento("aceito")}>Aceitar</button>
            <button type="button" className="btn-claro !py-2.5" onClick={() => salvarConsentimento("recusado")}>Recusar</button>
          </div>
        </div>
      )}
    </>
  );
}
