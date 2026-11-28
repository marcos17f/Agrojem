"use client";

import { useCallback, useEffect, useState } from "react";
import { Titulo, usePainel } from "../_componentes/Painel";
import { api, mensagemDe } from "../_lib/api";

type Status = { configurado: boolean; servidor?: string; instancia?: string; estado?: string; latenciaMs: number };
type Qr = { base64?: string; conectado: boolean };

const SELO: Record<string, { texto: string; cor: string }> = {
  open: { texto: "Conectado", cor: "bg-green-100 text-green-700" },
  connecting: { texto: "Conectando…", cor: "bg-amber-100 text-amber-700" },
  close: { texto: "Aguardando conexão", cor: "bg-amber-100 text-amber-700" },
};

/** Conexão do WhatsApp (Evolution): status da instância e QR para parear. Só ADMIN, conferido na API. */
export default function ConexaoWhatsapp() {
  const { sessao, avisar, confirmar } = usePainel();
  const [status, setStatus] = useState<Status | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const verificar = useCallback(() => {
    setErroCarga(null);
    api<Status>("/admin/whatsapp/status")
      .then(setStatus)
      .catch((e) => {
        const msg = mensagemDe(e);
        setErroCarga(msg);
        avisar(msg, "erro");
      });
  }, [avisar]);
  useEffect(() => { verificar(); }, [verificar]);

  async function gerarQr() {
    setOcupado(true);
    try {
      const r = await api<Qr>("/admin/whatsapp/qr");
      if (r.conectado) { setQr(null); avisar("WhatsApp já está conectado."); }
      else setQr(r.base64 ?? null);
      verificar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    } finally {
      setOcupado(false);
    }
  }

  async function desconectar() {
    if (!(await confirmar("Desconectar o WhatsApp da loja e limpar as conversas do chat? Clientes e orçamentos continuam salvos; ao reconectar, só as novas mensagens aparecem.", "Desconectar e limpar"))) return;
    setOcupado(true);
    try {
      await api("/admin/whatsapp/desconectar", { metodo: "POST" });
      setQr(null);
      avisar("WhatsApp desconectado e chat limpo. Gere um novo QR para parear.");
      verificar();
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    } finally {
      setOcupado(false);
    }
  }

  async function limparChat() {
    if (!(await confirmar("Limpar todas as conversas do chat do painel? Clientes e orçamentos continuam salvos.", "Limpar chat"))) return;
    setOcupado(true);
    try {
      await api("/admin/whatsapp/conversas", { metodo: "DELETE" });
      avisar("Conversas do chat limpas.");
    } catch (e) {
      avisar(mensagemDe(e), "erro");
    } finally {
      setOcupado(false);
    }
  }

  if (sessao && sessao.perfil !== "ADMIN") return <p className="text-tinta/60">Só administradores veem a conexão do WhatsApp.</p>;
  if (!status) {
    if (erroCarga) {
      return (
        <div role="alert" className="max-w-md space-y-4 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold text-red-700">{erroCarga}</p>
          <button type="button" onClick={verificar} className="btn-escuro text-sm">Tentar novamente</button>
        </div>
      );
    }
    return <p className="text-tinta/60">Carregando…</p>;
  }

  const selo = status.estado ? SELO[status.estado] ?? { texto: status.estado, cor: "bg-palha text-tinta/70" } : null;
  const conectado = status.estado === "open";

  return (
    <>
      <Titulo titulo="Conexão WhatsApp" texto="Ligue o número da loja à Evolution API para enviar e receber mensagens pelo painel." />

      {!status.configurado ? (
        <section className="rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <p className="font-bold">WhatsApp ainda não configurado.</p>
          <p className="mt-1 text-sm text-tinta/65">
            Defina <code className="rounded bg-palha px-1">EVOLUTION_API_URL</code>, <code className="rounded bg-palha px-1">EVOLUTION_API_KEY</code> e{" "}
            <code className="rounded bg-palha px-1">EVOLUTION_INSTANCE</code> no <code className="rounded bg-palha px-1">.env</code> da API e reinicie. Use um token novo da instância.
          </p>
        </section>
      ) : (
        <section className="space-y-5 rounded-3xl bg-white p-6 ring-1 ring-mata/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-lg font-extrabold">WhatsApp da loja (Evolution)</p>
                {selo && <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${selo.cor}`}>{selo.texto}</span>}
              </div>
              <p className="mt-1 text-sm text-tinta/65">
                Servidor: <span className="font-semibold">{status.servidor}</span> · Instância: <span className="font-semibold">{status.instancia}</span>
                {status.latenciaMs > 0 && <> · {status.latenciaMs} ms</>}
              </p>
            </div>
            <button type="button" onClick={verificar} className="btn bg-white !px-4 !py-2 text-sm text-tinta ring-1 ring-mata/15 hover:bg-palha">Verificar</button>
          </div>

          {!conectado && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid min-h-56 place-items-center rounded-2xl border-2 border-dashed border-mata/20 p-4">
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QR Code para parear o WhatsApp" className="size-48" />
                ) : (
                  <button type="button" onClick={gerarQr} disabled={ocupado} className="btn-escuro !px-4 !py-2 text-sm">{ocupado ? "Gerando…" : "Gerar QR Code"}</button>
                )}
              </div>
              <ol className="space-y-2 text-sm text-tinta/75">
                <li className="font-bold text-tinta">Como conectar, em 3 passos:</li>
                <li>1. Abra o <b>WhatsApp Business</b> no celular da loja.</li>
                <li>2. Menu <b>⋮</b> (Android) ou <b>Configurações</b> (iPhone) → <b>Aparelhos conectados</b>.</li>
                <li>3. <b>Conectar um aparelho</b> e aponte a câmera para o QR ao lado.</li>
                <li className="pt-1 text-xs text-tinta/55">Assim que parear, clique em “Verificar” e o selo fica verde.</li>
                <li className="pt-3">
                  <button type="button" onClick={limparChat} disabled={ocupado}
                    className="btn bg-white !px-3.5 !py-1.5 text-xs font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50">
                    Limpar conversas antigas do chat
                  </button>
                </li>
              </ol>
            </div>
          )}

          {conectado && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-tinta/65">Tudo certo: o número está conectado e pronto para enviar e receber mensagens.</p>
              <button type="button" onClick={desconectar} disabled={ocupado}
                className="btn bg-white !px-4 !py-2 text-sm font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50">
                {ocupado ? "Desconectando…" : "Desconectar / parear outro número"}
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
