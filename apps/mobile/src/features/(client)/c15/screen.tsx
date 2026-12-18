import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Eyebrow, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { Input, ErrorMessage } from "../../../shared/ui";
import { availabilityApi, catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useNow } from "../../../shared/hooks/useNow";
import { errorMessage } from "../../../shared/utils/errors";
import { availableSlotStarts } from "../../../shared/utils/slots";
import { dateHasPassed, dateIsValid, filterSelectableSlots, luandaDateOf, slotHasPassed } from "../../../shared/utils/availability";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDataHorario() {
  const { serviceId, providerId } = useLocalSearchParams<{ serviceId?: string; providerId?: string }>();
  const now = useNow();
  const [date, setDate] = useState(() => luandaDateOf());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const validDate = dateIsValid(date) && !dateHasPassed(date, now);
  const service = useApiQuery(["services", serviceId], () => catalogApi.service(serviceId!), { enabled: Boolean(serviceId) });
  const slots = useApiQuery(["availability", providerId, serviceId, date], () => availabilityApi.slots({ providerId: providerId!, serviceId: serviceId!, date }), { enabled: Boolean(providerId && serviceId && validDate) });
  const slotList = useMemo(
    () => filterSelectableSlots(date, availableSlotStarts(slots.data), now),
    [date, slots.data, now],
  );

  useEffect(() => { setSelectedTime(null); }, [date, providerId, serviceId]);
  useEffect(() => {
    if (selectedTime && slotHasPassed(date, selectedTime, now)) setSelectedTime(null);
  }, [date, selectedTime, now]);

  return <DesignScreen>
    <AppBar title="Data e horário" back onBack={() => router.back()} />
    <Page>
      <Eyebrow>RESERVA · PASSO 1 DE 2</Eyebrow>
      <Title className="mt-4">Quando te dá jeito?</Title>
      {service.isLoading ? <View className="mt-4"><SkeletonList rows={2} /></View> : null}
      <ErrorMessage message={service.error ? errorMessage(service.error, "Não foi possível carregar o serviço.") : null} onRetry={() => void service.refetch()} />
      <Text className="mt-3 text-[15px] text-muted font-body">
        {service.data?.name ?? "Serviço seleccionado"}
        {service.data ? ` · ${service.data.durationMinutes} min · No estabelecimento` : ""}
      </Text>
      <Input className="mt-5" label="Data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
      <ErrorMessage message={!dateIsValid(date) ? "Indica uma data válida no formato AAAA-MM-DD." : dateHasPassed(date, now) ? "Esta data já passou. Escolhe hoje ou um dia futuro." : null} />
      {slots.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
      <ErrorMessage message={slots.error ? errorMessage(slots.error, "Não foi possível carregar os horários.") : null} onRetry={() => void slots.refetch()} />
      {!slots.isLoading && !slots.error && slotList.length === 0 ? <Banner className="mt-4">Não existem horários disponíveis nesta data. Escolhe outro dia.</Banner> : null}
      <View className="mt-4 flex-row flex-wrap gap-2">
        {slotList.map((time) => <Pressable key={time} accessibilityRole="button" accessibilityState={{ selected: selectedTime === time }} onPress={() => setSelectedTime(time)} className={`rounded-xl px-4 py-3 ${selectedTime === time ? "bg-primary" : "bg-tile"}`}>
          <Text className={`font-body-semibold ${selectedTime === time ? "text-surface" : "text-ink"}`}>{time}</Text>
        </Pressable>)}
      </View>
      {selectedTime ? <Banner className="mt-4">Selecionado: {selectedTime} · Hora local de Angola.</Banner> : null}
      <PrimaryButton label="Rever reserva" className="mt-5" disabled={!serviceId || !providerId || !validDate || !selectedTime} onPress={() => router.push({ pathname: String(routeFor("C16")), params: { serviceId, providerId, date, startTime: selectedTime! } })} />
    </Page>
  </DesignScreen>;
}
