import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { z } from "zod";

/**
 * Webhook chamado pela API depois de cada alteração no painel: invalida o cache das páginas que usam essas tags.
 * Paralelo Spring: um @CacheEvict disparado de fora, protegido por segredo compartilhado.
 */
const Corpo = z.object({ tags: z.array(z.enum(["produtos", "promocoes", "loja"])).min(1) });

function segredoConfere(recebido: string | null): boolean {
  const esperado = process.env.REVALIDATE_SECRET;
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!segredoConfere(req.headers.get("x-revalidate-secret"))) {
    return Response.json({ erro: "Não autorizado." }, { status: 401 });
  }
  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return Response.json({ erro: "Informe as tags: produtos, promocoes ou loja." }, { status: 400 });
  corpo.data.tags.forEach((tag) => revalidateTag(tag));
  return Response.json({ revalidado: corpo.data.tags });
}
