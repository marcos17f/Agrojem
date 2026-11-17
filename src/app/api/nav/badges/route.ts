import { API_URL } from "@/lib/api";

export async function GET(req: Request) {
  if (!API_URL) return Response.json({ funilAbertos: 0, agendaHoje: 0, conversasNaoLidas: 0 });
  const cookie = req.headers.get("cookie") ?? "";
  const r = await fetch(`${API_URL}/v1/admin/nav/badges`, {
    headers: cookie ? { cookie } : undefined,
    cache: "no-store",
  });
  return new Response(r.body, {
    status: r.status,
    headers: { "content-type": r.headers.get("content-type") ?? "application/json;charset=UTF-8" },
  });
}
