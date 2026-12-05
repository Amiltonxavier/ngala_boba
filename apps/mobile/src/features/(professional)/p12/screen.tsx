import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { errorMessage } from "../../../shared/utils/errors";
import { dateIsValid, formatDateLabel, slotHasPassed, timeIsValid } from "../../../shared/utils/availability";
import { bookingModalityLabel } from "../../../shared/utils/bookings";
import { parseAmountInput, parseMinutesInput } from "../../../shared/utils/services";
import {
  proposalStatusLabel,
  proposalValidUntil,
} from "../../../shared/utils/proposals";

function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function ProfessionalCriarProposta() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const requestId = typeof params.id === "string" ? params.id : (params.id?.[0] ?? null);
  const queryClient = useQueryClient();

  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [validUntil, setValidUntil] = useState(() => addDays(today(), 3));
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [error, setError] = useState<string | null>(null);

  const request = useQuery({
    queryKey: ["request", requestId],
    queryFn: () => requestsApi.get(requestId as string),
    enabled: Boolean(requestId),
  });
  const proposals = useQuery({
    queryKey: ["request", requestId, "proposals"],
    queryFn: () => requestsApi.requestProposals(requestId as string, { limit: 20 }),
    enabled: Boolean(requestId),
  });
  const existing = proposals.data?.items[0] ?? null;

  const create = useMutation({
    mutationFn: (input: {
      priceKz: number;
      message: string;
      validUntil: string;
      startTime?: string;
      durationMinutes: number;
    }) => requestsApi.propose(requestId as string, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests"] });
      void queryClient.invalidateQueries({ queryKey: ["proposals"] });
      void queryClient.invalidateQueries({ queryKey: ["request", requestId] });
      router.replace({
        pathname: String(routeFor("P13")),
        params: { created: "1" },
      });
    },
    onError: (cause) => setError(errorMessage(cause, "Não foi possível enviar a proposta.")),
  });

  const submit = () => {
    if (!requestId || !request.data) {
      setError("Não foi possível identificar o pedido.");
      return;
    }
    if (request.data.status !== "open") {
      setError("Este pedido já está encerrado e não aceita propostas.");
      return;
    }
    const priceKz = parseAmountInput(price);
    if (priceKz === null || priceKz < 100) {
      setError("Indica um valor de pelo menos 100 Kz.");
      return;
    }
    if (message.trim().length < 5) {
      setError("Escreve uma mensagem com pelo menos 5 caracteres.");
      return;
    }
    if (message.trim().length > 1000) {
      setError("A mensagem não pode exceder 1000 caracteres.");
      return;
    }
    if (!dateIsValid(validUntil)) {
      setError("Indica a validade no formato AAAA-MM-DD.");
      return;
    }
    const validUntilIso = proposalValidUntil(validUntil.trim());
    if (new Date(validUntilIso) <= new Date()) {
      setError("A validade da proposta tem de ser futura.");
      return;
    }
    if (startTime.trim() && !timeIsValid(startTime)) {
      setError("Indica o horário no formato HH:MM ou deixa em branco.");
      return;
    }
    if (startTime.trim() && slotHasPassed(request.data.desiredDate.slice(0, 10), startTime.trim())) {
      setError("O horário proposto já passou. Escolhe uma hora futura ou deixa em branco.");
      return;
    }
    const durationMinutes = parseMinutesInput(duration);
    if (durationMinutes === null || durationMinutes < 15 || durationMinutes > 480) {
      setError("A duração tem de estar entre 15 e 480 minutos.");
      return;
    }

    setError(null);
    create.mutate({
      priceKz,
      message: message.trim(),
      validUntil: validUntilIso,
      ...(startTime.trim() ? { startTime: startTime.trim() } : {}),
      durationMinutes,
    });
  };

  return (
    <DesignScreen>
      <AppBar
        title="Criar proposta"
        back
        onBack={() =>
          router.push({
            pathname: String(routeFor("P11")),
            params: requestId ? { id: requestId } : {},
          })
        }
      />
      <Page>
        <Title>Uma proposta transparente.</Title>

        {request.isLoading || proposals.isLoading ? (
          <ActivityIndicator className="mt-6" />
        ) : null}

        {request.error ? (
          <ErrorMessage
            message={errorMessage(request.error, "Não foi possível carregar o pedido.")}
            onRetry={() => void request.refetch()}
          />
        ) : null}
        {proposals.error ? (
          <ErrorMessage
            message={errorMessage(proposals.error, "Não foi possível verificar propostas anteriores.")}
            onRetry={() => void proposals.refetch()}
          />
        ) : null}

        {request.data ? (
          <Card className="mt-4">
            <Text className="text-[16px] font-bold text-ink">{request.data.title}</Text>
            <Text className="mt-1 text-[13px] text-muted">
              {formatDateLabel(request.data.desiredDate.slice(0, 10))} ·{" "}
              {request.data.neighborhood}, {request.data.city} ·{" "}
              {bookingModalityLabel(request.data.modality)}
            </Text>
          </Card>
        ) : null}

        {existing ? (
          <>
            <Banner tone="warm">
              Já enviaste uma proposta para este pedido ({proposalStatusLabel(existing.status)}).
              Não é possível enviar outra.
            </Banner>
            <SecondaryButton
              label="Ver as minhas propostas"
              className="mt-4"
              onPress={() => router.push(routeFor("P13"))}
            />
          </>
        ) : request.data?.status === "open" ? (
          <FormStack className="mt-5">
            <Input
              label="Serviço · Kz"
              value={price}
              onChangeText={(value) => {
                setPrice(value);
                setError(null);
              }}
              placeholder="Ex.: 22 000"
              keyboardType="number-pad"
            />
            <Input
              label="Mensagem para a cliente"
              value={message}
              onChangeText={(value) => {
                setMessage(value);
                setError(null);
              }}
              placeholder="Ex.: incluo material e finalização."
              autoCapitalize="sentences"
              multiline
              maxLength={1000}
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Input
                  label="Válida até"
                  value={validUntil}
                  onChangeText={(value) => {
                    setValidUntil(value);
                    setError(null);
                  }}
                  placeholder="AAAA-MM-DD"
                />
              </View>
              <View className="flex-1">
                <Input
                  label="Duração · minutos"
                  value={duration}
                  onChangeText={(value) => {
                    setDuration(value);
                    setError(null);
                  }}
                  placeholder="60"
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <Input
              label="Horário proposto · opcional"
              value={startTime}
              onChangeText={(value) => {
                setStartTime(value);
                setError(null);
              }}
              placeholder="Ex.: 10:00"
            />

            <ErrorMessage message={error} />
            <Banner>
              A cliente vê o valor, o horário e a mensagem. A proposta expira no fim do dia de
              validade e não pode ser enviada duas vezes.
            </Banner>
            <PrimaryButton
              label={create.isPending ? "A enviar…" : "Enviar proposta"}
              onPress={submit}
              disabled={create.isPending || !request.data}
            />
          </FormStack>
        ) : null}

        {request.data && request.data.status !== "open" && !existing ? (
          <Banner tone="warm" className="mt-4">
            Este pedido já está encerrado e não aceita novas propostas.
          </Banner>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
