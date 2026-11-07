import { JsonLd } from "./JsonLd";
import { jsonLdFaq } from "@/lib/seo";

/** FAQ com <details> nativo (zero JS) + Schema FAQPage para aparecer rico no Google. */
export function Faq({ perguntas }: { perguntas: { p: string; r: string }[] }) {
  return (
    <div className="divide-y divide-mata/10 rounded-3xl border border-mata/10 bg-white">
      {perguntas.map(({ p, r }) => (
        <details key={p} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-bold">
            {p}
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-areia text-lg transition group-open:rotate-45">+</span>
          </summary>
          <p className="pt-3 text-tinta/70">{r}</p>
        </details>
      ))}
      <JsonLd dados={jsonLdFaq(perguntas)} />
    </div>
  );
}
