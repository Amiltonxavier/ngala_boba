import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { reviewVerificationSchema, type ReviewVerificationInput } from "@ngala/contracts";
import {
  AppBar,
  Caption,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi } from "../../../services";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";

export default function AdminPedirCorrecao() {
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const name = typeof params.name === "string" ? params.name : "";

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReviewVerificationInput>({
    resolver: zodResolver(reviewVerificationSchema),
    defaultValues: { status: "rejected", note: "" },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (values: ReviewVerificationInput) =>
      adminApi.reviewVerification(id, { status: values.status, note: values.note?.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      router.replace({
        pathname: routeFor("A13") as string,
        params: { status: "rejected", name, verificationId: id },
      });
    },
  });

  const onSubmit = (values: ReviewVerificationInput) => {
    setSubmitError(null);
    mutation.mutate(values);
  };

  return (
    <DesignScreen>
      <AppBar title="Pedir correcção" back onBack={() => router.push(routeFor("A07"))} />
      <Page>
        <Title>Explica o que falta.</Title>
        <Caption className="mt-3">A pessoa recebe esta mensagem para corrigir os documentos.</Caption>

        {name ? <Caption className="mt-2 text-ink">{name}</Caption> : null}

        <Controller
          control={control}
          name="note"
          render={({ field: { value, onChange } }) => (
            <DesignField
              className="mt-4"
              label="Mensagem para o profissional"
              placeholder="Envia uma fotografia nítida do BI, sem reflexos."
              value={value ?? ""}
              onChangeText={(v) => { onChange(v); setSubmitError(null); }}
              error={errors.note?.message ?? submitError}
            />
          )}
        />

        {mutation.error ? (
          <View className="mt-4">
            <ErrorMessage message={errorMessage(mutation.error, "Não foi possível enviar o pedido.")} />
          </View>
        ) : null}

        <PrimaryButton
          label={mutation.isPending ? "A enviar…" : "Enviar pedido de correcção"}
          className="mt-4"
          onPress={handleSubmit(onSubmit)}
          disabled={mutation.isPending || !id}
        />
      </Page>
    </DesignScreen>
  );
}
