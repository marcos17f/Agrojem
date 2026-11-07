/**
 * Logo provisório em código (as duas marcas lado a lado).
 * Na versão final, trocar pelos arquivos SVG oficiais que a loja enviar.
 */
export function Logo({ claro = true }: { claro?: boolean }) {
  const cor = claro ? "text-white" : "text-mata";
  return (
    <span className={`flex items-center gap-3 ${cor}`}>
      <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="11" className="fill-broto" />
        <path d="M20 7c4 5 8 9.5 8 14a8 8 0 0 1-16 0c0-4.5 4-9 8-14z" className="fill-anil" />
        <path d="M11 30c6-1 12-4 18-11-2 8-8 12-18 11z" className="fill-mata" />
      </svg>
      <span className="leading-none">
        <span className="font-display block text-[1.35rem] tracking-wide uppercase">Agrojem</span>
        <span className="block text-[10px] font-bold tracking-[0.18em] uppercase opacity-80">
          + Multigrãos Irrigação
        </span>
      </span>
    </span>
  );
}
