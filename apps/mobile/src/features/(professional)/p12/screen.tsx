import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { proposalFormSchema, type ProposalFormInput } from "@ngala/contracts";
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
import { proposalStatusLabel, proposalValidUntil } from "../../../shared/utils/proposals";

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

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProposalFormInput>({
    resolver: zodResolver(proposalFormSchema),
    defaultValues: {
      priceKz: "",
      message: "",
      validUntil: addDays(today(), 3),
      startTime: "",
      duration: "60",
    },
  });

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
      router.replace({ pathname: String(routeFor("P13")), params: { created: "1" } });
    },
    onError: (cause) => setSubmitError(errorMessage(cause, "Não foi possível enviar a proposta.")),
  });

  const onSubmit = (values: ProposalFormInput) => {
    if (!requestId || !request.data) {
      setSubmitError("Não foi possível identificar o pedido.");
      return;
    }
    if (request.data.status !== "open") {
      setSubmitError("Este pedido já está encerrado e não aceita propostas.");
      return;
    }
    const priceKz = parseAmountInput(values.priceKz);
    if (priceKz === null || priceKz < 100) {
      setSubmitError("Indica um valor de pelo menos 100 Kz.");
      return;
    }
    if (values.message.trim().length < 5) {
      setSubmitError("Escreve uma mensagem com pelo menos 5 caracteres.");
      return;
    }
    if (values.message.trim().length > 1000) {
      setSubmitError("A mensagem não pode exceder 1000 caracteres.");
      return;
    }
    if (!dateIsValid(values.validUntil)) {
      setSubmitError("Indica a validade no formato AAAA-MM-DD.");
      return;
    }
    const validUntilIso = proposalValidUntil(values.validUntil.trim());
    if (new Date(validUntilIso) <= new Date()) {
      setSubmitError("A validade da proposta tem de ser futura.");
      return;
    }
    const startTimeTrimmed = values.startTime?.trim() ?? "";
    if (startTimeTrimmed && !timeIsValid(startTimeTrimmed)) {
      setSubmitError("Indica o horário no formato HH:MM ou deixa em branco.");
      return;
    }
    if (startTimeTrimmed && slotHasPassed(request.data.desiredDate.slice(0, 10), startTimeTrimmed)) {
      setSubmitError("O horário proposto já passou. Escolhe uma hora futura ou deixa em branco.");
      return;
    }
    const durationMinutes = parseMinutesInput(values.duration);
    if (durationMinutes === null || durationMinutes < 15 || durationMinutes > 480) {
      setSubmitError("A duração tem de estar entre 15 e 480 minutos.");
      return;
    }

    setSubmitError(null);
    create.mutate({
      priceKz,
      message: values.message.trim(),
      validUntil: validUntilIso,
      ...(startTimeTrimmed ? { startTime: startTimeTrimmed } : {}),
      durationMinutes,
    });
  };

  return (
    <DesignScreen>
      <AppBar title="Criar proposta" back onBack={() => router.push({ pathname: String(routeFor("P11")), params: requestId ? { id: requestId } : {} })} />
      <Page>
        <Title>Uma proposta transparente.</Title>

        {request.isLoading || proposals.isLoading ? <View className="mt-6"><SkeletonList rows={3} /></View> : null}

        {request.error ? <ErrorMessage message={errorMessage(request.error, "Não foi possível carregar o pedido.")} onRetry={() => void request.refetch()} /> : null}
        {proposals.error ? <ErrorMessage message={errorMessage(proposals.error, "Não foi possível verificar propostas anteriores.")} onRetry={() => void proposals.refetch()} /> : null}

        {request.data ? (
          <Card className="mt-4">
            <Text className="text-[16px] font-body-bold text-ink">{request.data.title}</Text>
            <Text className="mt-1 text-[13px] text-muted font-body">
              {formatDateLabel(request.data.desiredDate.slice(0, 10))} · {request.data.neighborhood}, {request.data.city} · {bookingModalityLabel(request.data.modality)}
            </Text>
          </Card>
        ) : null}

        {existing ? (
          <>
            <Banner tone="warm">Já enviaste uma proposta para este pedido ({proposalStatusLabel(existing.status)}). Não é possível enviar outra.</Banner>
            <SecondaryButton label="Ver as minhas propostas" className="mt-4" onPress={() => router.push(routeFor("P13"))} />
          </>
        ) : request.data?.status === "open" ? (
          <FormStack className="mt-5">
            <Controller control={control} name="priceKz" render={({ field: { value, onChange } }) => (
              <Input label="Serviço · Kz" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="Ex.: 22 000" keyboardType="number-pad" error={errors.priceKz?.message} />
            )} />
            <Controller control={control} name="message" render={({ field: { value, onChange } }) => (
              <Input label="Mensagem para a cliente" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="Ex.: incluo material e finalização." autoCapitalize="sentences" multiline maxLength={1000} error={errors.message?.message} />
            )} />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Controller control={control} name="validUntil" render={({ field: { value, onChange } }) => (
                  <Input label="Válida até" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="AAAA-MM-DD" error={errors.validUntil?.message} />
                )} />
              </View>
              <View className="flex-1">
                <Controller control={control} name="duration" render={({ field: { value, onChange } }) => (
                  <Input label="Duração · minutos" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="60" keyboardType="number-pad" error={errors.duration?.message} />
                )} />
              </View>
            </View>
            <Controller control={control} name="startTime" render={({ field: { value, onChange } }) => (
              <Input label="Horário proposto · opcional" value={value ?? ""} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="Ex.: 10:00" error={errors.startTime?.message} />
            )} />

            <ErrorMessage message={submitError} />
            <Banner>A cliente vê o valor, o horário e a mensagem. A proposta expira no fim do dia de validade e não pode ser enviada duas vezes.</Banner>
            <PrimaryButton label={create.isPending ? "A enviar…" : "Enviar proposta"} onPress={handleSubmit(onSubmit)} loading={create.isPending} disabled={create.isPending || !request.data} />
          </FormStack>
        ) : null}

        {request.data && request.data.status !== "open" && !existing ? (
          <Banner tone="warm" className="mt-4">Este pedido já está encerrado e não aceita novas propostas.</Banner>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
