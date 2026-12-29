import "server-only";

/** Endereço da API Spring Boot (só no servidor; nunca vai para o navegador). Sem ele, o site usa os dados de reserva. */
export const API_URL = process.env.API_URL?.replace(/\/$/, "");

export type TagCache = "produtos" | "promocoes" | "loja";

/** Se o aviso da API (webhook) falhar nas 3 tentativas, a página se atualiza sozinha em até 1 hora. */
const REDE_DE_SEGURANCA = 3600;

/**
 * Busca na API com cache por tag (ISR): a página fica estática até a API chamar /api/revalidar com a tag.
 * Paralelo Angular: é como um HttpClient com cache que só é invalidado quando o back avisa.
 *
 * Se a API cair: no build usa a `reserva` (os dados atuais do site); em produção lança o erro, e o Next
 * continua servindo a última versão gerada da página (nunca quebra a página pública).
 */
// Build com a API fora: depois da 1ª falha, usa a reserva direto. Esperar 10 s em cada chamada fazia
// páginas como /drones passarem dos 60 s do build da Vercel (deploy falhava em 28/12/2026).
let apiForaNoBuild = false;

export async function buscarApi<T>(caminho: string, tag: TagCache, reserva: T): Promise<T> {
  if (!API_URL) return reserva;
  const noBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (noBuild && apiForaNoBuild) return reserva;
  try {
    const r = await fetch(`${API_URL}${caminho}`, {
      cache: "force-cache",
      next: { tags: [tag], revalidate: REDE_DE_SEGURANCA },
      signal: AbortSignal.timeout(noBuild ? 5_000 : 10_000),
    });
    if (!r.ok) throw new Error(`API respondeu ${r.status} em ${caminho}`);
    return (await r.json()) as T;
  } catch (erro) {
    if (noBuild) {
      apiForaNoBuild = true;
      console.warn(`[api] ${caminho} indisponível no build; usando dados de reserva no resto do build.`);
      return reserva;
    }
    throw erro;
  }
}
