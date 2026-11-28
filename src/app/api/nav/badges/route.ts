import { API_URL } from "@/lib/api";

export const maxDuration = 60;

export async function GET(req: Request) {
  if (!API_URL) {
    return Response.json(
      { funilAbertos: 0, agendaHoje: 0, conversasNaoLidas: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const cookie = req.headers.get("cookie") ?? "";
  try {
    const r = await fetch(`${API_URL}/v1/admin/nav/badges`, {
      headers: cookie ? { cookie } : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(55_000),
    });
    return new Response(r.body, {
      status: r.status,
      headers: {
        "content-type": r.headers.get("content-type") ?? "application/json;charset=UTF-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { title: "Servidor acordando", detail: "Não foi possível consultar os indicadores agora." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
