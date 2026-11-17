import { NextResponse, type NextRequest } from "next/server";
import { resolveLegacyRedirect } from "./app/admin/_lib/nav.config";

/**
 * Porteiro do painel: sem o cookie de sessão, manda para o login. Quem decide a permissão de verdade é a API
 * (valida o JWT e o perfil em cada chamada), então o segredo do JWT não precisa existir no site.
 * Paralelo Angular: um CanActivate na rota /admin; paralelo Spring: um filtro antes do controller.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const livre = pathname.startsWith("/admin/login");
  if (!livre && !req.cookies.has("agrojem_sessao")) {
    const login = req.nextUrl.clone();
    login.pathname = "/admin/login/";
    login.search = `?volta=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(login);
  }
  if (process.env.NEXT_PUBLIC_NEW_SIDEBAR !== "false") {
    const destino = resolveLegacyRedirect(pathname);
    if (destino && destino !== pathname) {
      const redir = req.nextUrl.clone();
      redir.pathname = destino;
      return NextResponse.redirect(redir);
    }
  }
  const resposta = NextResponse.next();
  resposta.headers.set("X-Robots-Tag", "noindex, nofollow");
  resposta.headers.set("Cache-Control", "no-store");
  return resposta;
}

export const config = { matcher: ["/admin", "/admin/:caminho*"] };
