"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Logo } from "@/components/Logo";
import { Campo } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";
import { errosDe, esquemaLogin } from "../_lib/esquemas";

function Formulario() {
  const router = useRouter();
  const volta = useSearchParams().get("volta");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [verSenha, setVerSenha] = useState(false);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = esquemaLogin.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    setErro("");
    if (!dados.success) return setErros(errosDe(dados.error));
    setErros({});
    setEnviando(true);
    try {
      await api("/auth/login", { metodo: "POST", corpo: dados.data });
      // só aceita voltar para dentro do painel (evita redirecionar para outro site)
      router.replace(volta?.startsWith("/admin/") ? volta : "/admin/");
    } catch (err) {
      setErro(mensagemDe(err));
      setEnviando(false);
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
        <input name="senha" type={verSenha ? "text" : "password"} autoComplete="current-password" className="campo" aria-invalid={!!erros.senha} />
      </Campo>
      <label className="flex items-center gap-2 text-sm text-tinta/70">
        <input type="checkbox" checked={verSenha} onChange={(e) => setVerSenha(e.target.checked)} />
        Mostrar senha
      </label>
      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
      <button type="submit" className="btn-escuro w-full" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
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
