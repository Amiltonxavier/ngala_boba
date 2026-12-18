import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { availabilityFormSchema, type AvailabilityFormInput } from "@ngala/contracts";
import { AppBar, Banner, Body, Card, DesignScreen, Page, PrimaryButton, SecondaryButton, Segmented, Title } from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { availabilityApi, geographyApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";
import { confirmAction } from "../../../shared/utils/confirm";
import {
  DAY_SHORT_LABELS,
  blockLabel,
  dateHasPassed,
  dateIsValid,
  exceptionLabel,
  scheduleLabel,
  timeRangeIsValid,
} from "../../../shared/utils/availability";

const isTimeError = (start: string, end: string) =>
  `Indica horas válidas no formato HH:MM, com o fim depois do início (${start}–${end}).`;

export default function ProfessionalDisponibilidade() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;

  const [error, setError] = useState<string | null>(null);

  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AvailabilityFormInput>({
    resolver: zodResolver(availabilityFormSchema),
    defaultValues: {
      scheduleDay: 1,
      scheduleStart: "08:00",
      scheduleEnd: "12:00",
      exceptionDate: "",
      exceptionWorking: false,
      exceptionStart: "10:00",
      exceptionEnd: "12:00",
      zoneId: null,
    },
  });

  const scheduleDay = watch("scheduleDay");
  const scheduleStart = watch("scheduleStart");
  const scheduleEnd = watch("scheduleEnd");
  const exceptionDate = watch("exceptionDate");
  const exceptionWorking = watch("exceptionWorking");
  const exceptionStart = watch("exceptionStart");
  const exceptionEnd = watch("exceptionEnd");
  const zoneId = watch("zoneId");

  const schedules = useQuery({
    queryKey: ["provider", "availability", "schedules", providerId],
    queryFn: () => availabilityApi.schedules(providerId as string),
    enabled: Boolean(providerId),
  });
  const exceptions = useQuery({
    queryKey: ["provider", "availability", "exceptions", providerId],
    queryFn: () => availabilityApi.exceptions(providerId as string),
    enabled: Boolean(providerId),
  });
  const blocks = useQuery({
    queryKey: ["provider", "availability", "blocks", providerId],
    queryFn: () => availabilityApi.blocks(providerId as string),
    enabled: Boolean(providerId),
  });
  const locations = useQuery({
    queryKey: ["provider", "locations", providerId],
    queryFn: () => providersApi.locations(providerId as string, { limit: 100 }),
    enabled: Boolean(providerId),
  });
  const zones = useQuery({
    queryKey: ["geography", "municipalities"],
    queryFn: () => geographyApi.list({ type: "municipality" }),
  });

  const invalidate = (section: "schedules" | "exceptions" | "blocks" | "locations") =>
    queryClient.invalidateQueries({ queryKey: ["provider", section === "locations" ? "locations" : "availability", providerId] });

  const createSchedule = useMutation({
    mutationFn: () =>
      availabilityApi.createSchedule({
        providerId: providerId as string,
        dayOfWeek: scheduleDay,
        startTime: scheduleStart.trim(),
        endTime: scheduleEnd.trim(),
      }),
    onSuccess: () => {
      setError(null);
      void invalidate("schedules");
    },
    onError: (cause) => setError(errorMessage(cause, "Não foi possível adicionar o horário.")),
  });
  const removeSchedule = useMutation({
    mutationFn: (id: string) => availabilityApi.removeSchedule(id),
    onSuccess: () => void invalidate("schedules"),
    onError: (cause) => setError(errorMessage(cause, "Não foi possível remover o horário.")),
  });
  const saveException = useMutation({
    mutationFn: () =>
      availabilityApi.setException({
        providerId: providerId as string,
        date: exceptionDate.trim(),
        isWorking: exceptionWorking,
        ...(exceptionWorking
          ? { startTime: exceptionStart.trim(), endTime: exceptionEnd.trim() }
          : { startTime: null, endTime: null }),
      }),
    onSuccess: () => {
      setError(null);
      setValue("exceptionDate", "");
      void invalidate("exceptions");
    },
    onError: (cause) => setError(errorMessage(cause, "Não foi possível guardar a excepção.")),
  });
  const removeException = useMutation({
    mutationFn: (id: string) => availabilityApi.removeException(id),
    onSuccess: () => void invalidate("exceptions"),
    onError: (cause) => setError(errorMessage(cause, "Não foi possível remover a excepção.")),
  });
  const removeBlock = useMutation({
    mutationFn: (id: string) => availabilityApi.removeBlock(id),
    onSuccess: () => void invalidate("blocks"),
    onError: (cause) => setError(errorMessage(cause, "Não foi possível remover o bloqueio.")),
  });
  const addLocation = useMutation({
    mutationFn: (input: { label: string; latitude: number; longitude: number }) =>
      providersApi.addLocation(providerId as string, input),
    onSuccess: () => {
      setError(null);
      void invalidate("locations");
    },
    onError: (cause) => setError(errorMessage(cause, "Não foi possível adicionar a zona.")),
  });
  const removeLocation = useMutation({
    mutationFn: (id: string) => providersApi.removeLocation(providerId as string, id),
    onSuccess: () => void invalidate("locations"),
    onError: (cause) => setError(errorMessage(cause, "Não foi possível remover a zona.")),
  });

  const addSchedule = () => {
    if (!timeRangeIsValid(scheduleStart, scheduleEnd)) {
      setError(isTimeError(scheduleStart, scheduleEnd));
      return;
    }
    setError(null);
    createSchedule.mutate();
  };

  const addException = () => {
    if (!dateIsValid(exceptionDate)) {
      setError("Indica a data no formato AAAA-MM-DD.");
      return;
    }
    if (dateHasPassed(exceptionDate)) {
      setError("Esta data já passou. Escolhe hoje ou um dia futuro.");
      return;
    }
    if (exceptionWorking && !timeRangeIsValid(exceptionStart, exceptionEnd)) {
      setError(isTimeError(exceptionStart, exceptionEnd));
      return;
    }
    setError(null);
    saveException.mutate();
  };

  const addZone = () => {
    const zone = zones.data?.find((item) => item.id === zoneId);
    if (!zone) {
      setError("Escolhe a zona que queres adicionar.");
      return;
    }
    setError(null);
    addLocation.mutate({
      label: zone.name,
      latitude: Number(zone.latitude ?? 0),
      longitude: Number(zone.longitude ?? 0),
    });
  };

  const confirmRemove = async (message: string, action: () => void) => {
    if (await confirmAction(message)) action();
  };

  useEffect(() => {
    if (zoneId || !zones.data?.length) return;
    setValue("zoneId", zones.data[0].id);
  }, [zones.data, zoneId, setValue]);

  const loading = schedules.isLoading || exceptions.isLoading || blocks.isLoading || locations.isLoading;

  return (
    <DesignScreen>
      <AppBar title="Disponibilidade" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        <Title>A tua agenda, as tuas regras.</Title>
        <Body className="mt-3 text-muted">
          Define quando atendes, fecha dias e limita zonas. As reservas confirmadas não são alteradas.
        </Body>

        {loading ? <ActivityIndicator className="mt-6" /> : null}
        {!providerId && !me.isLoading ? <ErrorMessage message="Ainda não existe perfil profissional nesta conta." /> : null}
        {error ? <ErrorMessage message={error} /> : null}

        <Text className="mt-6 text-[18px] font-heading text-ink">Horário semanal</Text>
        {schedules.error ? (
          <ErrorMessage message={errorMessage(schedules.error, "Não foi possível carregar os horários.")} onRetry={() => void schedules.refetch()} />
        ) : null}
        {schedules.data?.length === 0 ? <Text className="mt-2 text-[13px] text-muted font-body">Ainda não há janelas de atendimento.</Text> : null}
        <View className="mt-3 gap-2">
          {schedules.data?.map((schedule) => (
            <View key={schedule.id} className="flex-row items-center justify-between rounded-xl bg-surface px-4 py-3">
              <Text className="flex-1 text-[13px] text-ink font-body">{scheduleLabel(schedule.dayOfWeek, schedule.startTime, schedule.endTime)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover ${scheduleLabel(schedule.dayOfWeek, schedule.startTime, schedule.endTime)}`} onPress={() => void confirmRemove("Remover esta janela de atendimento?", () => removeSchedule.mutate(schedule.id))} className="ml-3 py-1 web:hover:opacity-80 active:opacity-70">
                <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Card className="mt-4">
          <Text className="text-[15px] font-body-semibold text-ink">Adicionar janela</Text>
          <View className="mt-3 flex-row flex-wrap gap-1">
            {DAY_SHORT_LABELS.map((label, day) => {
              const selected = day === scheduleDay;
              return (
                <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setValue("scheduleDay", day)} className={`rounded-full px-2 py-2 ${selected ? "bg-primary" : "bg-tile"}`}>
                  <Text className={`text-[11px] font-body-medium ${selected ? "text-white" : "text-primary"}`}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <Controller control={control} name="scheduleStart" render={({ field: { value, onChange } }) => (
                <Input label="Início" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="08:00" error={errors.scheduleStart?.message} />
              )} />
            </View>
            <View className="flex-1">
              <Controller control={control} name="scheduleEnd" render={({ field: { value, onChange } }) => (
                <Input label="Fim" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="12:00" error={errors.scheduleEnd?.message} />
              )} />
            </View>
          </View>
          <PrimaryButton label={createSchedule.isPending ? "A adicionar…" : "Adicionar horário"} className="mt-3" onPress={addSchedule} loading={createSchedule.isPending} disabled={createSchedule.isPending || !providerId} />
        </Card>

        <Text className="mt-6 text-[18px] font-heading text-ink">Excepções</Text>
        <Text className="mt-1 text-[13px] leading-[18px] text-muted font-body">Fecha um dia ou define um horário diferente para uma data.</Text>
        {exceptions.data?.length === 0 ? <Text className="mt-2 text-[13px] text-muted font-body">Sem excepções marcadas.</Text> : null}
        <View className="mt-3 gap-2">
          {exceptions.data?.map((exception) => (
            <View key={exception.id} className="flex-row items-center justify-between rounded-xl bg-surface px-4 py-3">
              <Text className="flex-1 text-[13px] text-ink font-body">{exceptionLabel(exception)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover ${exceptionLabel(exception)}`} onPress={() => void confirmRemove("Remover esta excepção?", () => removeException.mutate(exception.id))} className="ml-3 py-1 web:hover:opacity-80 active:opacity-70">
                <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Card className="mt-4">
          <Segmented items={["Dia não útil", "Horário especial"]} active={exceptionWorking ? "Horário especial" : "Dia não útil"} onChange={(item) => setValue("exceptionWorking", item === "Horário especial")} />
          <FormStack className="mt-3">
            <Controller control={control} name="exceptionDate" render={({ field: { value, onChange } }) => (
              <Input label="Data" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="AAAA-MM-DD" error={errors.exceptionDate?.message} />
            )} />
            {exceptionWorking ? (
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Controller control={control} name="exceptionStart" render={({ field: { value, onChange } }) => (
                    <Input label="Início" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="10:00" error={errors.exceptionStart?.message} />
                  )} />
                </View>
                <View className="flex-1">
                  <Controller control={control} name="exceptionEnd" render={({ field: { value, onChange } }) => (
                    <Input label="Fim" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="12:00" error={errors.exceptionEnd?.message} />
                  )} />
                </View>
              </View>
            ) : null}
            <SecondaryButton label={saveException.isPending ? "A guardar…" : "Guardar excepção"} onPress={addException} disabled={saveException.isPending || !providerId} />
          </FormStack>
        </Card>

        <Text className="mt-6 text-[18px] font-heading text-ink">Bloqueios</Text>
        <Text className="mt-1 text-[13px] leading-[18px] text-muted font-body">Períodos privados que impedem novas marcações.</Text>
        {blocks.data?.length === 0 ? <Text className="mt-2 text-[13px] text-muted font-body">Sem bloqueios marcados.</Text> : null}
        <View className="mt-3 gap-2">
          {blocks.data?.map((block) => (
            <View key={block.id} className="rounded-xl bg-surface px-4 py-3">
              <Text className="text-[13px] text-ink font-body">{blockLabel(block)}</Text>
              {block.reason ? <Text className="mt-1 text-[12px] text-muted font-body">{block.reason}</Text> : null}
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover bloqueio de ${blockLabel(block)}`} onPress={() => void confirmRemove("Remover este bloqueio?", () => removeBlock.mutate(block.id))} className="mt-2 self-start py-1 web:hover:opacity-80 active:opacity-70">
                <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>
        <SecondaryButton label="Criar bloqueio" className="mt-3" onPress={() => router.push(routeFor("P22"))} />

        <Text className="mt-6 text-[18px] font-heading text-ink">Zonas de atendimento</Text>
        {locations.error ? <ErrorMessage message={errorMessage(locations.error, "Não foi possível carregar as zonas.")} onRetry={() => void locations.refetch()} /> : null}
        {locations.data?.items.length === 0 ? <Text className="mt-2 text-[13px] text-muted font-body">Sem zonas. Adiciona pelo menos uma.</Text> : null}
        <View className="mt-3 gap-2">
          {locations.data?.items.map((location) => (
            <View key={location.id} className="flex-row items-center justify-between rounded-xl bg-surface px-4 py-3">
              <Text className="flex-1 text-[13px] text-ink font-body">{location.label}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover zona ${location.label}`} onPress={() => void confirmRemove(`Remover a zona ${location.label}?`, () => removeLocation.mutate(location.id))} className="ml-3 py-1 web:hover:opacity-80 active:opacity-70">
                <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Card className="mt-4">
          <Text className="text-[15px] font-body-semibold text-ink">Adicionar zona</Text>
          {zones.isLoading ? <ActivityIndicator className="mt-3" /> : null}
          {zones.error ? <ErrorMessage message={errorMessage(zones.error, "Não foi possível carregar as zonas disponíveis.")} onRetry={() => void zones.refetch()} /> : null}
          <View className="mt-3 flex-row flex-wrap gap-2">
            {zones.data?.map((zone) => {
              const selected = zone.id === zoneId;
              return (
                <Pressable key={zone.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setValue("zoneId", zone.id)} className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-tile"}`}>
                  <Text className={`text-[13px] font-body-medium ${selected ? "text-white" : "text-primary"}`}>{zone.name}</Text>
                </Pressable>
              );
            })}
          </View>
          <PrimaryButton label={addLocation.isPending ? "A adicionar…" : "Adicionar zona"} className="mt-3" onPress={addZone} loading={addLocation.isPending} disabled={addLocation.isPending || !providerId} />
        </Card>

        <Banner className="mt-4">Os clientes só vêem horários disponíveis. Alterações aqui aplicam-se imediatamente à grelha.</Banner>
      </Page>
    </DesignScreen>
  );
}
