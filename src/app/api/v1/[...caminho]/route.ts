import { API_URL } from "@/lib/api";

/** Garante tempo suficiente para a API acordar no plano grátis (Render) sem a função da Vercel cortar antes. */
export const maxDuration = 60;

/**
 * Proxy do navegador para a API: o painel e o registro de cliques chamam /api/v1/... no próprio domínio do site.
 * Assim o cookie de sessão (httpOnly) fica no domínio do site — o middleware enxerga — e não precisa de CORS.
 * Paralelo Angular: o proxy.conf.json do `ng serve`, só que valendo também em produção.
 */
type Contexto = { params: Promise<{ caminho: string[] }> };

async function repassar(req: Request, { params }: Contexto) {
  if (!API_URL) return Response.json({ title: "API não configurada", detail: "Defina API_URL no servidor do site." }, { status: 503 });
  const { caminho } = await params;
  const url = new URL(req.url);
  const cabecalhos = new Headers();
  for (const nome of ["content-type", "cookie", "accept"]) {
    const valor = req.headers.get(nome);
    if (valor) cabecalhos.set(nome, valor);
  }
  // IP real do visitante para o rate limit da API (ela só guarda o hash, nunca o IP)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip");
  if (ip) cabecalhos.set("x-forwarded-for", ip);
  // a API só confia neste IP junto com o segredo compartilhado; sem isso ela veria sempre o IP do proxy (limite vira global)
  const segredo = process.env.REVALIDATE_SECRET;
  if (ip && segredo) {
    cabecalhos.set("x-ip-cliente", ip);
    cabecalhos.set("x-proxy-segredo", segredo);
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}/v1/${caminho.map(encodeURIComponent).join("/")}${url.search}`, {
      method: req.method,
      headers: cabecalhos,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(55_000),
    });
  } catch {
    return Response.json(
      { title: "Servidor acordando", detail: "O servidor está iniciando. Aguarde alguns segundos e tente novamente." },
      { status: 503 },
    );
  }

  const volta = new Headers();
  for (const nome of ["content-type", "content-disposition"]) {
    const valor = resposta.headers.get(nome);
    if (valor) volta.set(nome, valor);
  }
  const cookies = typeof resposta.headers.getSetCookie === "function" ? resposta.headers.getSetCookie() : [];
  if (cookies.length > 0) {
    for (const c of cookies) volta.append("set-cookie", c);
  } else {
    const sc = resposta.headers.get("set-cookie");
    if (sc) volta.set("set-cookie", sc);
  }
  return new Response(resposta.body, { status: resposta.status, headers: volta });
}

export { repassar as GET, repassar as POST, repassar as PUT, repassar as PATCH, repassar as DELETE };
