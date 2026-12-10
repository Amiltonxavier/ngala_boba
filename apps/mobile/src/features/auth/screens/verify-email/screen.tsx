import { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, SecondaryButton, Title } from "../../../../shared/components/design";
import { Button, ErrorMessage, FormStack } from "../../../../shared/ui";
import { OtpCodeField } from "../../components/OtpCodeField";
import { homeRouteFor, routeFor } from "../../../../shared/constants/design/routes";
import { authService } from "../../services/authService";
import { useAuthFlowStore } from "../../store/authFlowStore";
import { useSessionStore } from "../../../../store/sessionStore";
import { OTP_LENGTH } from "../../constants";

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ email?: string; next?: string; expiresAt?: string }>();
  const storedEmail = useAuthFlowStore((state) => state.pendingEmail);
  const storedExpiresAt = useAuthFlowStore((state) => state.expiresAt);
  const email = typeof params.email === "string" ? params.email : storedEmail;
  const expiresAt = typeof params.expiresAt === "string" ? params.expiresAt : storedExpiresAt;
  const devCode = useAuthFlowStore((state) => state.devCode);
  const otpRequestError = useAuthFlowStore((state) => state.otpRequestError);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(null);
      setExpired(true);
      return;
    }

    const target = Date.parse(expiresAt);
    if (Number.isNaN(target)) {
      setRemainingMs(null);
      setExpired(true);
      return;
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemainingMs(0);
        setExpired(true);
        if (interval) clearInterval(interval);
      } else {
        setRemainingMs(diff);
        setExpired(false);
      }
    };

    update();
    interval = setInterval(update, 1000);
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [expiresAt]);

  const submit = async () => {
    if (!email) {
      setError("Volta ao início de sessão e pede um novo código.");
      return;
    }
    if (code.length !== OTP_LENGTH) {
      setError("Introduz os seis dígitos do código.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authService.verifyOtp({ email, code });
      setCode("");
      useAuthFlowStore.getState().clearChallenge();
      if (params.next === "provider") {
        router.replace(routeFor("P02"));
        return;
      }
      const role = useSessionStore.getState().user?.role;
      router.replace(role === "customer" || !role ? routeFor("C07") : homeRouteFor(role));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível confirmar o código.");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!email) {
      router.replace(routeFor("C03"));
      return;
    }
    setResending(true);
    setError(null);
    try {
      const response = await authService.requestOtp({ email });
      useAuthFlowStore.getState().setChallenge(email, response.devCode, response.expiresAt);
      setCode("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível pedir outro código.");
    } finally {
      setResending(false);
    }
  };

  const resendDisabled = resending || loading || (remainingMs !== null && remainingMs > 0);

  return <DesignScreen>
    <AppBar title="Verificar e-mail" back onBack={() => router.push(routeFor("C03"))} />
    <Page>
      <Title>Confirma que és tu.</Title>
      {email ? <Text className="mt-3 text-[15px] leading-[21px] text-muted">Introduz o código de 6 dígitos enviado para {email}.</Text> : null}

      {!email ? <>
        <Banner className="mt-5">Não encontrámos o pedido de autenticação. Pede um novo código para continuar.</Banner>
        <SecondaryButton label="Ir para iniciar sessão" className="mt-4" onPress={() => router.replace(routeFor("C03"))} />
      </> : <>
        <FormStack className="mt-6">
          <OtpCodeField value={code} onChangeText={(value) => { setCode(value); setError(null); }} error={error} />
          <Button title="Confirmar e continuar" onPress={submit} loading={loading} />
        </FormStack>
        <ErrorMessage message={otpRequestError} />
        {devCode ? <Banner className="mt-4">Código de desenvolvimento: {devCode}</Banner> : null}
        {expiresAt && remainingMs !== null ? (
          <Text className="mt-4 text-[13px] leading-[18px] text-muted" accessibilityLabel="Tempo restante">
            Tempo restante: {formatCountdown(remainingMs)}
          </Text>
        ) : null}
        {expired ? (
          <Text className="mt-2 text-[13px] leading-[18px] text-[#B3261E]">O código expirou. Pede um novo código.</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: resendDisabled }}
          disabled={resendDisabled}
          onPress={resend}
          className="mt-4 self-start rounded-full bg-soft px-4 py-2"
          style={({ pressed }) => ({ opacity: resendDisabled ? 0.55 : pressed ? 0.88 : 1 })}
        >
          <Text className="text-[14px] font-semibold text-primary">Reenviar o código</Text>
        </Pressable>
      </>}
    </Page>
  </DesignScreen>;
}