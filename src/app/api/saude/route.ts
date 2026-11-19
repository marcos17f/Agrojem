import { API_URL } from "@/lib/api";

/** Permite aguardar o cold start da API no plano grátis da Vercel (até 60 s). */
export const maxDuration = 60;

/**
 * Rota de aquecimento chamada em background ao abrir a tela de login:
 * acorda a API (Render) e o banco (Neon) enquanto o usuário digita e-mail e senha.
 */
export async function GET() {
  if (!API_URL) {
    return Response.json({ ok: false, motivo: "sem_api" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const r = await fetch(`${API_URL}/actuator/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(55_000),
    });
    return Response.json(
      r.ok ? { ok: true } : { ok: false, acordando: true },
      { status: r.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, acordando: true },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
