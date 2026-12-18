import { useState } from "react";
import { Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterInput } from "@ngala/contracts";
import { AppBar, DesignScreen, Page, Title } from "../../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input, PhoneInput } from "../../../../shared/ui";
import { routeFor } from "../../../../shared/constants/design/routes";
import { authService } from "../../services/authService";
import { useAuthFlowStore } from "../../store/authFlowStore";

export default function ClientRegistrationScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  const next = typeof params.next === "string" ? params.next : undefined;

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", phone: "" },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = async (values: RegisterInput) => {
    setSubmitError(null);
    try {
      const response = await authService.register(values);
      reset();
      useAuthFlowStore.getState().setChallenge(values.email, response.devCode);
      router.replace({ pathname: "/client/feedback", params: { variant: "account-created", ...(next ? { next } : {}) } });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Não foi possível criar a conta.");
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Criar conta" back onBack={() => router.push(routeFor("C02"))} />
      <Page>
        <Title>Vamos conhecer-nos.</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted font-body">Começa pelo essencial.</Text>
        <FormStack className="mt-6">
          <Controller
            control={control}
            name="fullName"
            render={({ field: { value, onChange } }) => (
              <Input
                label="Nome completo"
                value={value}
                onChangeText={onChange}
                placeholder="O teu nome"
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                error={errors.fullName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange } }) => (
              <Input
                label="E-mail"
                value={value}
                onChangeText={onChange}
                placeholder="nome@email.com"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="next"
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange } }) => (
              <PhoneInput value={value} onChangeText={onChange} returnKeyType="done" onSubmitEditing={handleSubmit(onSubmit)} error={errors.phone?.message} />
            )}
          />
          <ErrorMessage message={submitError} />
          <Button title="Criar conta e receber código" onPress={handleSubmit(onSubmit)} loading={isSubmitting} />
        </FormStack>
        <Text className="mt-4 text-[13px] leading-[18px] text-muted font-body">Ao continuar, aceitas os Termos de utilização e a Política de privacidade.</Text>
      </Page>
    </DesignScreen>
  );
}
