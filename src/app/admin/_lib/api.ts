/** Cliente do painel: chama a API pelo proxy /api/v1 do próprio site (o cookie de sessão vai junto sozinho). */

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
    /** Erros por campo vindos do Bean Validation (ProblemDetail.campos). */
    public campos: Record<string, string> = {},
  ) {
    super(mensagem);
  }
}

type Opcoes = { metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; corpo?: unknown; arquivo?: FormData; signal?: AbortSignal };

/** "/admin/produtos?busca=x" → "/api/v1/admin/produtos/?busca=x" (o site usa barra final nas rotas). */
function url(caminho: string) {
  const [rota, busca] = caminho.split("?");
  return `/api/v1${rota}/${busca ? `?${busca}` : ""}`;
}

export async function api<T>(caminho: string, { metodo = "GET", corpo, arquivo, signal }: Opcoes = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url(caminho), {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: arquivo ?? (corpo === undefined ? undefined : JSON.stringify(corpo)),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErroApi(0, "Sem conexão com o servidor. Confira a internet e tente de novo.");
  }
  if (r.status === 401 && !caminho.startsWith("/auth/login")) {
    window.location.href = `/admin/login/?volta=${encodeURIComponent(window.location.pathname)}`;
    throw new ErroApi(401, "Sua sessão expirou. Entre de novo.");
  }
  if (!r.ok) {
    const p = (await r.json().catch(() => ({}))) as { detail?: string; campos?: Record<string, string> };
    throw new ErroApi(r.status, p.detail ?? "Algo deu errado. Tente de novo.", p.campos ?? {});
  }
  if (r.status === 204) return undefined as T;
  return (await r.json()) as T;
}

export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Algo deu errado. Tente de novo.";
}
