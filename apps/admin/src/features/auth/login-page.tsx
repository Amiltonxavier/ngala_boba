import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { errorMessage } from "../../shared/api/api-client";
import { readSession, saveSession } from "../../shared/api/session";
import { InlineNotice } from "../../shared/components/data-state";
import { requestOtp, verifyOtp, type OtpRequestResult } from "./auth-api";

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary";
const buttonClass =
  "rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [otp, setOtp] = useState<OtpRequestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestMutation = useMutation({
    mutationFn: requestOtp,
    onSuccess: (result) => {
      setOtp(result);
      setError(null);
    },
    onError: (cause: unknown) => setError(errorMessage(cause)),
  });

  const verifyMutation = useMutation({
    mutationFn: () => verifyOtp(email, code),
    onSuccess: (session) => {
      if (session.user.role !== "admin") {
        setError("Esta conta não tem permissões de administrador.");
        return;
      }
      saveSession(session);
      navigate("/", { replace: true });
    },
    onError: (cause: unknown) => setError(errorMessage(cause)),
  });

  if (readSession()?.user.role === "admin") return <Navigate to="/" replace />;

  function handleRequest(event: FormEvent) {
    event.preventDefault();
    setError(null);
    requestMutation.mutate(email);
  }

  function handleVerify(event: FormEvent) {
    event.preventDefault();
    setError(null);
    verifyMutation.mutate();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-7 shadow-sm sm:p-9">
        <div className="flex items-center gap-3">
          <span className="h-10 w-10 rounded-xl bg-primary" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-semibold">Ngala boba</h1>
            <p className="text-sm text-ink/50">Painel de administração</p>
          </div>
        </div>

        <p className="mt-8 text-sm text-ink/60">
          Inicie sessão com o e-mail da conta de administrador. Enviaremos um código de verificação.
        </p>

        <form onSubmit={handleRequest} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">
            E-mail
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@ngalaboba.ao"
              className={`mt-1.5 ${inputClass}`}
            />
          </label>
          <button type="submit" disabled={requestMutation.isPending} className={buttonClass}>
            {otp ? "Reenviar código" : requestMutation.isPending ? "A enviar…" : "Enviar código"}
          </button>
        </form>

        {otp ? (
          <form onSubmit={handleVerify} className="mt-6 space-y-4 border-t border-line pt-6">
            <div>
              <h2 className="text-sm font-semibold">Verificação em duas etapas</h2>
              <p className="mt-1 text-xs text-ink/60">Código enviado para {otp.sentTo}.</p>
              {otp.devCode ? (
                <p className="mt-2 rounded-lg bg-gold/10 px-3 py-2 text-xs text-ink">
                  Ambiente de desenvolvimento — código: <strong>{otp.devCode}</strong>
                </p>
              ) : null}
            </div>
            <label className="block text-sm font-medium">
              Código de 6 dígitos
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className={`mt-1.5 tracking-widest ${inputClass}`}
              />
            </label>
            <button
              type="submit"
              disabled={verifyMutation.isPending || code.length !== 6}
              className={`w-full ${buttonClass}`}
            >
              {verifyMutation.isPending ? "A verificar…" : "Entrar"}
            </button>
          </form>
        ) : null}

        {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
      </div>
    </main>
  );
}
