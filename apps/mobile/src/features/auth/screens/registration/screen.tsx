import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, Title } from "../../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../../shared/ui";
import { routeFor } from "../../../../shared/constants/design/routes";
import { authService } from "../../services/authService";
import { useAuthFlowStore } from "../../store/authFlowStore";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClientRegistrationScreen() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ fullName?: string; email?: string; phone?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const normalizedEmail = email.trim().toLowerCase();
  const valid = fullName.trim().length >= 2 && emailPattern.test(normalizedEmail) && (!phone.trim() || phone.replace(/\D/g, "").length >= 9);

  const submit = async () => {
    if (!valid) {
      setFieldErrors({
        ...(fullName.trim().length < 2 ? { fullName: "Introduz o teu nome completo." } : {}),
        ...(!emailPattern.test(normalizedEmail) ? { email: "Introduz um endereço de e-mail válido." } : {}),
        ...(phone.trim() && phone.replace(/\D/g, "").length < 9 ? { phone: "Introduz um número válido ou deixa o campo vazio." } : {}),
      });
      setError("Confirma o nome, o e-mail e o número de telemóvel.");
      return;
    }
    setFieldErrors({});
    setLoading(true);
    setError(null);
    try {
      await authService.register({ fullName: fullName.trim(), email: normalizedEmail, ...(phone.trim() ? { phone: phone.trim() } : {}), role: "customer" });
      setFullName("");
      setEmail("");
      setPhone("");
      useAuthFlowStore.getState().setChallenge(normalizedEmail);

      try {
        const response = await authService.requestOtp({ email: normalizedEmail });
        useAuthFlowStore.getState().setChallenge(normalizedEmail, response.devCode);
      } catch (cause) {
        const otpError = cause instanceof Error ? cause.message : "Não foi possível enviar o código.";
        useAuthFlowStore.getState().setChallenge(normalizedEmail, null, otpError);
      }
      router.replace({ pathname: "/client/feedback", params: { variant: "account-created" } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível criar a conta.");
    } finally {
      setLoading(false);
    }
  };

  return <DesignScreen>
    <AppBar title="Criar conta" back onBack={() => router.push(routeFor("C02"))} />
    <Page>
      <Title>Vamos conhecer-nos.</Title>
      <Text className="mt-3 text-[15px] leading-[21px] text-muted">Começa pelo essencial.</Text>
      <FormStack className="mt-6">
        <Input label="Nome completo" value={fullName} onChangeText={(value) => { setFullName(value); setError(null); setFieldErrors((current) => ({ ...current, fullName: undefined })); }} placeholder="O teu nome" autoCapitalize="words" autoComplete="name" returnKeyType="next" error={fieldErrors.fullName} />
        <Input label="E-mail" value={email} onChangeText={(value) => { setEmail(value); setError(null); setFieldErrors((current) => ({ ...current, email: undefined })); }} placeholder="nome@email.com" keyboardType="email-address" autoComplete="email" returnKeyType="next" error={fieldErrors.email} />
        <Input label="Telemóvel · opcional" value={phone} onChangeText={(value) => { setPhone(value); setError(null); setFieldErrors((current) => ({ ...current, phone: undefined })); }} placeholder="+244 900 000 000" keyboardType="phone-pad" autoComplete="tel" returnKeyType="done" onSubmitEditing={submit} error={fieldErrors.phone} />
        <ErrorMessage message={error} />
        <Button title="Criar conta e receber código" onPress={submit} loading={loading} />
      </FormStack>
      <Text className="mt-4 text-[13px] leading-[18px] text-muted">Ao continuar, aceitas os Termos de utilização e a Política de privacidade.</Text>
    </Page>
  </DesignScreen>;
}
