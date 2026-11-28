"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { Campo, usePainel } from "../_componentes/Painel";
import { api, ErroApi, mensagemDe } from "../_lib/api";
import { errosDe, esquemaLogin } from "../_lib/esquemas";
import type { Sessao } from "../_lib/tipos";

const STATUS_ACORDANDO = new Set([0, 502, 503, 504]);

function Formulario() {
  const router = useRouter();
  const { definirSessao } = usePainel();
  const volta = useSearchParams().get("volta");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [demorando, setDemorando] = useState(false);
  const [aquecendo, setAquecendo] = useState(false);
  const [verSenha, setVerSenha] = useState(false);

  // Acorda a API (Render) e o banco (Neon) em background assim que a tela abre, enquanto o usuário digita.
  useEffect(() => {
    const ctrl = new AbortController();
    let ativo = true;
    const aviso = window.setTimeout(() => {
      if (ativo) setAquecendo(true);
    }, 2500);

    async function aquecer() {
      try {
        for (let tentativa = 1; tentativa <= 2 && ativo; tentativa++) {
          const r = await fetch("/api/saude/", { cache: "no-store", signal: ctrl.signal });
          if (r.ok) break;
          const dados = (await r.json().catch(() => ({}))) as { acordando?: boolean };
          if (!dados.acordando) break;
        }
      } catch {
        // silencioso: nunca trava o formulário de login
      } finally {
        if (ativo) {
          window.clearTimeout(aviso);
          setAquecendo(false);
        }
      }
    }

    void aquecer();
    return () => {
      ativo = false;
      window.clearTimeout(aviso);
      ctrl.abort();
    };
  }, []);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = esquemaLogin.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    setErro("");
    if (!dados.success) return setErros(errosDe(dados.error));
    setErros({});
    setEnviando(true);
    setDemorando(false);
    const timerDemora = window.setTimeout(() => setDemorando(true), 3000);
    try {
      let sessao: Sessao;
      try {
        sessao = await api<Sessao>("/auth/login", { metodo: "POST", corpo: dados.data });
      } catch (err) {
        // Se a 1ª chamada expirou no proxy enquanto o Render terminava o cold start, tenta 1x automaticamente.
        if (err instanceof ErroApi && STATUS_ACORDANDO.has(err.status)) {
          setDemorando(true);
          await new Promise((r) => window.setTimeout(r, 1500));
          sessao = await api<Sessao>("/auth/login", { metodo: "POST", corpo: dados.data });
        } else {
          throw err;
        }
      }
      // Aproveita a sessão já devolvida pelo login para evitar um GET /auth/eu extra na entrada do painel.
      definirSessao(sessao);
      // só aceita voltar para dentro do painel e nunca para a própria tela de login
      router.replace(volta?.startsWith("/admin/") && !volta.startsWith("/admin/login") ? volta : "/admin/");
    } catch (err) {
      setErro(mensagemDe(err));
      setEnviando(false);
    } finally {
      window.clearTimeout(timerDemora);
      setDemorando(false);
    }
  }

  return (
    <form onSubmit={entrar} noValidate className="w-full max-w-sm space-y-5 rounded-3xl bg-white p-8 shadow-xl shadow-mata/10">
      <div className="rounded-2xl bg-mata p-4"><Logo /></div>
      <div>
        <h1 className="titulo text-4xl text-mata">Entrar no painel</h1>
        <p className="mt-1 text-sm text-tinta/60">Produtos, promoções e métricas do site.</p>
      </div>
      <Campo rotulo="E-mail ou usuário" erro={erros.email}>
        <input name="email" type="text" autoCapitalize="none" autoComplete="username" className="campo" aria-invalid={!!erros.email} />
      </Campo>
      <Campo rotulo="Senha" erro={erros.senha}>
        <div className="relative">
          <input name="senha" type={verSenha ? "text" : "password"} autoComplete="current-password" className="campo pr-11" aria-invalid={!!erros.senha} />
          <button type="button" onClick={() => setVerSenha((v) => !v)} aria-pressed={verSenha}
            aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"} title={verSenha ? "Ocultar senha" : "Mostrar senha"}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-tinta/45 transition hover:text-tinta">
            {verSenha ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M3 3l18 18" /><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" />
                <path d="M9.9 4.2A10.7 10.7 0 0 1 12 4c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.2 4.2M6.6 6.6A17.8 17.8 0 0 0 2 11s3.5 7 10 7c1 0 1.9-.1 2.7-.4" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </Campo>
      {aquecendo && !enviando && (
        <p role="status" className="rounded-xl bg-palha/80 px-4 py-2.5 text-xs font-semibold text-mata">
          Preparando o servidor em segundo plano… você já pode digitar seus dados.
        </p>
      )}
      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
      <button type="submit" className="btn-escuro w-full" disabled={enviando}>
        {enviando ? (demorando ? "Acordando servidor, aguarde…" : "Entrando…") : "Entrar"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-full place-items-center px-4 py-10">
      <Suspense>
        <Formulario />
      </Suspense>
    </div>
  );
}
