import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { BackLink, Button, Field, Screen } from "../../src/components/ui";
import { api, ApiError } from "../../src/lib/api";
import { useAuth } from "../../src/lib/auth-store";
import type { Session } from "@ngala/contracts";

export default function RegisterScreen() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const setSession = useAuth((state) => state.setSession);

  const register = useMutation({
    mutationFn: () =>
      api<Session>("/auth/register", {
        method: "POST",
        auth: false,
        body: { fullName, email, phone: phone || undefined },
      }),
    onSuccess: async (session) => {
      await setSession(session);
      router.replace("/(tabs)");
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível criar a conta."),
  });

  const valid = fullName.trim().length >= 2 && /\S+@\S+\.\S+/.test(email);

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-4">
        <Text className="text-[28px] font-bold text-ink">Criar conta</Text>
        <Text className="mt-2 text-[15px] text-muted">
          Começa com o teu nome e e-mail. Confirmamos a conta com um código.
        </Text>
      </View>
      <View className="px-6 pt-8">
        <Field label="Nome completo" value={fullName} onChangeText={setFullName} placeholder="Ana Manuel" />
        <Field
          label="E-mail"
          value={email}
          onChangeText={(value) => setEmail(value.toLowerCase().trim())}
          placeholder="ana@exemplo.ao"
          keyboardType="email-address"
        />
        <Field
          label="Telemóvel (opcional)"
          value={phone}
          onChangeText={setPhone}
          placeholder="9xx xxx xxx"
          keyboardType="phone-pad"
        />
        {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
        <Button label="Criar conta" disabled={!valid} loading={register.isPending} onPress={() => register.mutate()} />
        <Button
          label="Já tenho conta"
          variant="ghost"
          className="mt-2"
          onPress={() => router.replace("/auth/otp")}
        />
      </View>
    </Screen>
  );
}
