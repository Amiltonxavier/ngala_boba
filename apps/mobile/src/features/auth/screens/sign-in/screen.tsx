import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, DesignScreen, Page, SecondaryButton, Title } from "../../../../shared/components/design";
import { Button, FormStack, Input } from "../../../../shared/ui";
import { routeFor } from "../../../../shared/constants/design/routes";
import { authService } from "../../services/authService";
import { useAuthFlowStore } from "../../store/authFlowStore";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClientSignInScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  const next = typeof params.next === "string" ? params.next : undefined;
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailPattern.test(normalizedEmail)) {
      setError("Introduz um endereço de e-mail válido.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await authService.requestOtp({ email: normalizedEmail });
      useAuthFlowStore.getState().setChallenge(normalizedEmail, response.devCode, response.expiresAt);
      setEmail("");
      router.push({ pathname: String(routeFor("C05")), params: { email: normalizedEmail, ...(next ? { next } : {}) } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível pedir o código.");
    } finally {
      setLoading(false);
    }
  };

  return <DesignScreen>
    <AppBar title="Iniciar sessão"
      back
      onBack={() => router.push(routeFor("C01"))}
    />
    <Page>
      <Title>Bom ter-te de volta.</Title>
      <FormStack className="mt-6">
        <Input
          label="E-mail"
          value={email}
          onChangeText={(value) => { setEmail(value); setError(null); }}
          placeholder="nome@email.com"
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="send"
          onSubmitEditing={submit}
          error={error}
        />
        <Button
          title="Receber código"
          onPress={submit}
          loading={loading}
        />
      </FormStack>
      <SecondaryButton
        label="Criar uma conta"
        className="mt-4"
        onPress={() => router.push({ pathname: String(routeFor("C04")), params: next ? { next } : {} })}
      />
    </Page>
  </DesignScreen>;
}
