import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { BackLink, Button, Field, Screen } from "../../src/components/ui";
import { api, ApiError } from "../../src/lib/api";
import { useAuth } from "../../src/lib/auth-store";
import type { Session } from "@ngala/contracts";

interface OtpResponse {
  sentTo: string;
  expiresAt: string;
  devCode?: string;
}

export default function OtpScreen() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const setSession = useAuth((state) => state.setSession);

  const request = useMutation({
    mutationFn: () =>
      api<OtpResponse>("/auth/otp/request", {
        method: "POST",
        auth: false,
        body: { email: email.toLowerCase().trim() },
      }),
    onSuccess: (result) => {
      setDevCode(result.devCode ?? null);
      setError(null);
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível enviar o código."),
  });

  const verify = useMutation({
    mutationFn: () =>
      api<Session>("/auth/otp/verify", {
        method: "POST",
        auth: false,
        body: { email: email.toLowerCase().trim(), code },
      }),
    onSuccess: async (session) => {
      await setSession(session);
      router.replace("/(tabs)");
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Código inválido."),
  });

  const emailValid = /\S+@\S+\.\S+/.test(email);

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-4">
        <Text className="text-[28px] font-bold text-ink">Iniciar sessão</Text>
        <Text className="mt-2 text-[15px] text-muted">
          Enviamos um código de seis dígitos para o teu e-mail.
        </Text>
      </View>
      <View className="px-6 pt-8">
        <Field
          label="E-mail"
          value={email}
          onChangeText={(value) => setEmail(value.toLowerCase().trim())}
          placeholder="ana@exemplo.ao"
          keyboardType="email-address"
        />
        <Button
          label={request.isSuccess ? "Reenviar código" : "Enviar código"}
          disabled={!emailValid}
          loading={request.isPending}
          onPress={() => request.mutate()}
        />

        {devCode ? (
          <View className="mt-6 rounded-card border border-gold bg-[#FDF3E0] p-4">
            <Text className="text-[13px] font-semibold text-[#8A6218]">Código de desenvolvimento</Text>
            <Text className="mt-1 text-[26px] font-bold tracking-[4px] text-ink">{devCode}</Text>
          </View>
        ) : null}

        {request.isSuccess ? (
          <View className="mt-6">
            <Field
              label="Código de verificação"
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              keyboardType="number-pad"
            />
            {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
            <Button
              label="Entrar"
              disabled={code.length !== 6}
              loading={verify.isPending}
              onPress={() => verify.mutate()}
            />
          </View>
        ) : (
          error && <Text className="mt-4 text-[14px] text-danger">{error}</Text>
        )}

        <Button
          label="Criar conta"
          variant="ghost"
          className="mt-2"
          onPress={() => router.replace("/auth/register")}
        />
      </View>
    </Screen>
  );
}
