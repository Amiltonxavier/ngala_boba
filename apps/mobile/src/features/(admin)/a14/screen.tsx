import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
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
  const [message, setMessage] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      adminApi.reviewVerification(id, { status: "rejected", note: message.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      router.replace({
        pathname: routeFor("A13") as string,
        params: { status: "rejected", name, verificationId: id },
      });
    },
  });

  const submit = () => {
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      setValidationError("Indica pelo menos 3 caracteres.");
      return;
    }
    if (trimmed.length > 500) {
      setValidationError("Máximo de 500 caracteres.");
      return;
    }
    setValidationError(null);
    mutation.mutate();
  };

  return (
    <DesignScreen>
      <AppBar title="Pedir correcção" back onBack={() => router.push(routeFor("A07"))} />
      <Page>
        <Title>Explica o que falta.</Title>
        <Caption className="mt-3">
          A pessoa recebe esta mensagem para corrigir os documentos.
        </Caption>

        {name ? <Caption className="mt-2 text-ink">{name}</Caption> : null}

        <DesignField
          className="mt-4"
          label="Mensagem para o profissional"
          placeholder="Envia uma fotografia nítida do BI, sem reflexos."
          value={message}
          onChangeText={setMessage}
          error={validationError}
        />

        {mutation.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(mutation.error, "Não foi possível enviar o pedido.")}
            />
          </View>
        ) : null}

        <PrimaryButton
          label={mutation.isPending ? "A enviar…" : "Enviar pedido de correcção"}
          className="mt-4"
          onPress={submit}
          disabled={mutation.isPending || !id}
        />
      </Page>
    </DesignScreen>
  );
}
