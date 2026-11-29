import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { availabilityApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";
import { dateIsValid, luandaIso, timeRangeIsValid } from "../../../shared/utils/availability";

const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

export default function ProfessionalBloquearPeriodo() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;
  const [date, setDate] = useState(today);
  const [fullDay, setFullDay] = useState(true);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const createBlock = useMutation({
    mutationFn: () => {
      const startsAt = fullDay ? luandaIso(date, "00:00") : luandaIso(date, startTime.trim());
      const endsAt = fullDay ? luandaIso(date, "23:59") : luandaIso(date, endTime.trim());
      return availabilityApi.createBlock({
        providerId: providerId as string,
        startsAt,
        endsAt,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["provider", "availability", "blocks", providerId] });
      router.replace(routeFor("P09"));
    },
    onError: (cause) => setError(errorMessage(cause, "Não foi possível criar o bloqueio.")),
  });

  const submit = () => {
    if (!providerId) {
      setError("Não foi possível identificar o teu perfil profissional.");
      return;
    }
    if (!dateIsValid(date)) {
      setError("Indica a data no formato AAAA-MM-DD.");
      return;
    }
    if (!fullDay && !timeRangeIsValid(startTime, endTime)) {
      setError("Indica horas válidas no formato HH:MM, com o fim depois do início.");
      return;
    }
    setError(null);
    createBlock.mutate();
  };

  return (
    <DesignScreen>
      <AppBar title="Bloquear período" back onBack={() => router.push(routeFor("P09"))} />
      <Page>
        <Title>Reserva tempo para ti.</Title>

        {me.isLoading ? <ActivityIndicator className="mt-6" /> : null}

        <FormStack className="mt-5">
          <Input
            label="Data"
            value={date}
            onChangeText={(value) => { setDate(value); setError(null); }}
            placeholder="AAAA-MM-DD"
          />

          <Segmented
            items={["Dia inteiro", "Parcial"]}
            active={fullDay ? "Dia inteiro" : "Parcial"}
            onChange={(item) => setFullDay(item === "Dia inteiro")}
          />

          {fullDay ? null : (
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Input
                  label="Início"
                  value={startTime}
                  onChangeText={(value) => { setStartTime(value); setError(null); }}
                  placeholder="09:00"
                />
              </View>
              <View className="flex-1">
                <Input
                  label="Fim"
                  value={endTime}
                  onChangeText={(value) => { setEndTime(value); setError(null); }}
                  placeholder="12:00"
                />
              </View>
            </View>
          )}

          <Input
            label="Motivo · privado"
            value={reason}
            onChangeText={setReason}
            placeholder="Ex.: consulta médica"
            autoCapitalize="sentences"
            maxLength={200}
          />

          <ErrorMessage message={error} />
          <Banner>
            O bloqueio impede novas marcações nesse período. As reservas já confirmadas mantêm-se.
          </Banner>
          <PrimaryButton
            label={createBlock.isPending ? "A bloquear…" : "Bloquear este período"}
            onPress={submit}
            disabled={createBlock.isPending || !providerId}
          />
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
