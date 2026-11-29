import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Eyebrow, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { Input, ErrorMessage } from "../../../shared/ui";
import { availabilityApi, catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { availableSlotStarts } from "../../../shared/utils/slots";
import { routeFor } from "../../../shared/constants/design/routes";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const todayInLuanda = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda" }).format(new Date());

export default function ClientDataHorario() {
  const { serviceId, providerId } = useLocalSearchParams<{ serviceId?: string; providerId?: string }>();
  const [date, setDate] = useState(() => todayInLuanda());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const validDate = datePattern.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
  const service = useApiQuery(["services", serviceId], () => catalogApi.service(serviceId!), { enabled: Boolean(serviceId) });
  const slots = useApiQuery(["availability", providerId, serviceId, date], () => availabilityApi.slots({ providerId: providerId!, serviceId: serviceId!, date }), { enabled: Boolean(providerId && serviceId && validDate) });
  const slotList = useMemo(() => availableSlotStarts(slots.data), [slots.data]);

  useEffect(() => { setSelectedTime(null); }, [date, providerId, serviceId]);

  return <DesignScreen>
    <AppBar title="Data e horário" back onBack={() => router.back()} />
    <Page>
      <Eyebrow>RESERVA · PASSO 1 DE 2</Eyebrow>
      <Title className="mt-4">Quando te dá jeito?</Title>
      {service.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={service.error ? errorMessage(service.error, "Não foi possível carregar o serviço.") : null} onRetry={() => void service.refetch()} />
      <Text className="mt-3 text-[15px] text-muted">
        {service.data?.name ?? "Serviço seleccionado"}
        {service.data ? ` · ${service.data.durationMinutes} min · No estabelecimento` : ""}
      </Text>
      <Input className="mt-5" label="Data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
      <ErrorMessage message={!validDate ? "Indica uma data válida no formato AAAA-MM-DD." : null} />
      {slots.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={slots.error ? errorMessage(slots.error, "Não foi possível carregar os horários.") : null} onRetry={() => void slots.refetch()} />
      {!slots.isLoading && !slots.error && slotList.length === 0 ? <Banner className="mt-4">Não existem horários disponíveis nesta data. Escolhe outro dia.</Banner> : null}
      <View className="mt-4 flex-row flex-wrap gap-2">
        {slotList.map((time) => <Pressable key={time} accessibilityRole="button" accessibilityState={{ selected: selectedTime === time }} onPress={() => setSelectedTime(time)} className={`rounded-[12px] px-4 py-3 ${selectedTime === time ? "bg-primary" : "bg-soft"}`}>
          <Text className={`font-semibold ${selectedTime === time ? "text-surface" : "text-ink"}`}>{time}</Text>
        </Pressable>)}
      </View>
      {selectedTime ? <Banner className="mt-4">Selecionado: {selectedTime} · Hora local de Angola.</Banner> : null}
      <PrimaryButton label="Rever reserva" className="mt-5" disabled={!serviceId || !providerId || !validDate || !selectedTime} onPress={() => router.push({ pathname: String(routeFor("C16")), params: { serviceId, providerId, date, startTime: selectedTime! } })} />
    </Page>
  </DesignScreen>;
}
