import type { Icone as NomeIcone } from "@/lib/produtos";

type Props = { nome: NomeIcone | "zap" | "seta" | "check" | "pin" | "relogio" | "instagram" | "lista" | "fechar" | "menu"; className?: string };

/** Ícones SVG próprios (sem lib externa = menos JS no bundle). */
export function Icone({ nome, className = "size-6" }: Props) {
  const comum = { className, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, viewBox: "0 0 24 24" };
  switch (nome) {
    case "drone":
      return (<svg {...comum}><circle cx="5" cy="5" r="2.5" /><circle cx="19" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" /><path d="M7 7l3 3M17 7l-3 3M7 17l3-3M17 17l-3-3" /><rect x="9.5" y="9.5" width="5" height="5" rx="1.2" /></svg>);
    case "bateria":
      return (<svg {...comum}><rect x="3" y="7" width="16" height="10" rx="2" /><path d="M21 10v4M8 12h4M10 10v4" /></svg>);
    case "helice":
      return (<svg {...comum}><circle cx="12" cy="12" r="1.8" /><path d="M12 10.2C10 5 6 4 4 5.5 6 7.5 9 9.5 12 10.2zM12 13.8c2 5.2 6 6.2 8 4.7-2-2-5-4-8-4.7z" /></svg>);
    case "bico":
      return (<svg {...comum}><path d="M9 3h6v5l-1.5 3h-3L9 8z" /><path d="M12 14v1M8 17l-1 2M16 17l1 2M12 18v3M10 15.5 9 16.5M14 15.5l1 1" /></svg>);
    case "controle":
      return (<svg {...comum}><rect x="3" y="8" width="18" height="11" rx="3" /><path d="M8 3l2 5M16 3l-2 5" /><circle cx="8" cy="13.5" r="1.5" /><circle cx="16" cy="13.5" r="1.5" /></svg>);
    case "aspersor":
      return (<svg {...comum}><path d="M12 21v-8M9 21h6M12 13l-4-4M12 13l4-4" /><path d="M4 7c1-1 2-1 3 0M17 7c1-1 2-1 3 0M3 11c.6-.6 1.4-.6 2 0M19 11c.6-.6 1.4-.6 2 0" /></svg>);
    case "cano":
      return (<svg {...comum}><path d="M3 8h9a3 3 0 0 1 3 3v10M3 12h7a1 1 0 0 1 1 1v8" /><path d="M3 7v6M10 21h6" /></svg>);
    case "gota":
      return (<svg {...comum}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" /><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" /></svg>);
    case "relogio":
      return (<svg {...comum}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
    case "gado":
      return (<svg {...comum}><path d="M4 5c0 2 1.5 3 3 3M20 5c0 2-1.5 3-3 3" /><path d="M7 8h10l-1 7a4 4 0 0 1-8 0z" /><circle cx="10" cy="11.5" r=".6" fill="currentColor" /><circle cx="14" cy="11.5" r=".6" fill="currentColor" /><path d="M10.5 16h3" /></svg>);
    case "bomba":
      return (<svg {...comum}><circle cx="9" cy="13" r="5" /><path d="M14 13h7M9 8V4h4M3 19h12" /><circle cx="9" cy="13" r="1.5" /></svg>);
    case "semente":
      return (<svg {...comum}><path d="M12 21v-7" /><path d="M12 14C12 9 8 7 4 7c0 4 3 7 8 7zM12 12c0-4 3-7 8-7 0 4-3 7-8 7z" /></svg>);
    case "tora":
      return (<svg {...comum}><ellipse cx="6" cy="12" rx="3" ry="5" /><path d="M6 7h12c1.7 0 3 2.2 3 5s-1.3 5-3 5H6" /><ellipse cx="6" cy="12" rx="1" ry="2" /></svg>);
    case "folha":
      return (<svg {...comum}><path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z" /><path d="M5 19 13 11" /></svg>);
    case "software":
      return (<svg {...comum}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M7 12l3-3 2 2 4-4" /></svg>);
    case "zap":
      return (<svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.06c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.76-1.09-4.5-3.92-4.64-4.1-.13-.18-1.1-1.47-1.1-2.81 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34l.51.01c.16 0 .38-.06.6.46.23.54.77 1.87.84 2 .07.14.11.3.02.48-.09.18-.13.29-.27.45-.13.16-.28.35-.4.47-.13.13-.27.28-.12.55.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.58-.07.16-.18.67-.78.85-1.05.18-.27.36-.22.6-.13.25.09 1.57.74 1.84.88.27.13.45.2.52.31.07.11.07.65-.17 1.33z" /></svg>);
    case "seta":
      return (<svg {...comum}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
    case "check":
      return (<svg {...comum}><path d="M4 12.5l5 5L20 6.5" /></svg>);
    case "pin":
      return (<svg {...comum}><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>);
    case "instagram":
      return (<svg {...comum}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></svg>);
    case "lista":
      return (<svg {...comum}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>);
    case "menu":
      return (<svg {...comum}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
    case "fechar":
      return (<svg {...comum}><path d="M6 6l12 12M18 6 6 18" /></svg>);
  }
}
