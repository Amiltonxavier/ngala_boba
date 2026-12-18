import { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { verifyOtpSchema, type VerifyOtpInput } from "@ngala/contracts";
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

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
  } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: email ?? "", code: "" },
  });

  // keep email in sync with resolved value
  useEffect(() => {
    if (email) setValue("email", email);
  }, [email, setValue]);

  const [submitError, setSubmitError] = useState<string | null>(null);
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

  const onSubmit = async (values: VerifyOtpInput) => {
    if (!email) {
      setSubmitError("Volta ao início de sessão e pede um novo código.");
      return;
    }
    setSubmitError(null);
    try {
      await authService.verifyOtp(values);
      reset({ email: email ?? "", code: "" });
      useAuthFlowStore.getState().clearChallenge();
      if (params.next === "provider") {
        router.replace(routeFor("P02"));
        return;
      }
      const role = useSessionStore.getState().user?.role;
      router.replace(role === "customer" || !role ? routeFor("C07") : homeRouteFor(role));
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Não foi possível confirmar o código.");
    }
  };

  const resend = async () => {
    if (!email) {
      router.replace(routeFor("C03"));
      return;
    }
    setResending(true);
    setSubmitError(null);
    try {
      const response = await authService.requestOtp({ email });
      useAuthFlowStore.getState().setChallenge(email, response.devCode, response.expiresAt);
      reset({ email, code: "" });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Não foi possível pedir outro código.");
    } finally {
      setResending(false);
    }
  };

  const resendDisabled = resending || isSubmitting || (remainingMs !== null && remainingMs > 0);

  return (
    <DesignScreen>
      <AppBar title="Verificar e-mail" back onBack={() => router.push(routeFor("C03"))} />
      <Page>
        <Title>Confirma que és tu.</Title>
        {email ? <Text className="mt-3 text-[15px] leading-[21px] text-muted font-body">Introduz o código de 6 dígitos enviado para {email}.</Text> : null}

        {!email ? (
          <>
            <Banner className="mt-5">Não encontrámos o pedido de autenticação. Pede um novo código para continuar.</Banner>
            <SecondaryButton label="Ir para iniciar sessão" className="mt-4" onPress={() => router.replace(routeFor("C03"))} />
          </>
        ) : (
          <>
            <FormStack className="mt-6">
              <Controller
                control={control}
                name="code"
                render={({ field: { value, onChange } }) => (
                  <OtpCodeField value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} error={errors.code?.message ?? submitError} />
                )}
              />
              <Button title="Confirmar e continuar" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
            </FormStack>
            <ErrorMessage message={otpRequestError} />
            {devCode ? <Banner className="mt-4">Código de desenvolvimento: {devCode}</Banner> : null}
            {expiresAt && remainingMs !== null ? (
              <Text className="mt-4 text-[13px] leading-[18px] text-muted font-body" accessibilityLabel="Tempo restante">
                Tempo restante: {formatCountdown(remainingMs)}
              </Text>
            ) : null}
            {expired ? (
              <Text className="mt-2 text-[13px] leading-[18px] text-error font-body">O código expirou. Pede um novo código.</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: resendDisabled }}
              disabled={resendDisabled}
              onPress={resend}
              className="mt-4 self-start rounded-full bg-tile px-4 py-2"
              style={({ pressed }) => ({ opacity: resendDisabled ? 0.55 : pressed ? 0.88 : 1 })}
            >
              <Text className="text-[13px] font-body-semibold text-primary">Reenviar o código</Text>
            </Pressable>
          </>
        )}
      </Page>
    </DesignScreen>
  );
}
