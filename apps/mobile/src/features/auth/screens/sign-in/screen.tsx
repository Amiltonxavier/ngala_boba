import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { requestOtpSchema, type RequestOtpInput } from "@ngala/contracts";
import { AppBar, DesignScreen, Page, SecondaryButton, Title } from "../../../../shared/components/design";
import { Button, FormStack, Input } from "../../../../shared/ui";
import { routeFor } from "../../../../shared/constants/design/routes";
import { authService } from "../../services/authService";
import { useAuthFlowStore } from "../../store/authFlowStore";

export default function ClientSignInScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  const next = typeof params.next === "string" ? params.next : undefined;

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<RequestOtpInput>({
    resolver: zodResolver(requestOtpSchema),
    defaultValues: { email: "" },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = async (values: RequestOtpInput) => {
    setSubmitError(null);
    try {
      const response = await authService.requestOtp(values);
      useAuthFlowStore.getState().setChallenge(values.email, response.devCode, response.expiresAt);
      reset();
      router.push({ pathname: String(routeFor("C05")), params: { email: values.email, ...(next ? { next } : {}) } });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Não foi possível pedir o código.");
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Iniciar sessão" back onBack={() => router.push(routeFor("C01"))} />
      <Page>
        <Title>Bom ter-te de volta.</Title>
        <FormStack className="mt-6">
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange } }) => (
              <Input
                label="E-mail"
                value={value}
                onChangeText={(text) => { onChange(text); setSubmitError(null); }}
                placeholder="nome@email.com"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="send"
                onSubmitEditing={handleSubmit(onSubmit)}
                error={errors.email?.message ?? submitError}
              />
            )}
          />
          <Button title="Receber código" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
        </FormStack>
        <SecondaryButton
          label="Criar uma conta"
          className="mt-4"
          onPress={() => router.push({ pathname: String(routeFor("C04")), params: next ? { next } : {} })}
        />
      </Page>
    </DesignScreen>
  );
}
