import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { availabilityApi, bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { availableSlotStarts } from "../../../shared/utils/slots";
import { ErrorMessage, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReagendarReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const details = booking.data;
  const [date, setDate] = useState("");
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const serviceSlots = useApiQuery(
    ["availability", "reschedule", details?.providerId, details?.serviceId, date],
    () => availabilityApi.slots({ providerId: details!.providerId!, serviceId: details!.serviceId!, date }),
    { enabled: Boolean(validDate && details?.providerId && details?.serviceId) },
  );
  // Proposal bookings have no serviceId; the API computes their slots from the
  // recorded duration of the booking itself.
  const bookingSlots = useApiQuery(
    ["availability", "reschedule-booking", bookingId, date],
    () => availabilityApi.bookingSlots(bookingId!, date),
    { enabled: Boolean(validDate && bookingId && details && !details.serviceId) },
  );
  const slots = details?.serviceId ? serviceSlots : bookingSlots;
  const times = useMemo(() => availableSlotStarts(slots.data), [slots.data]);
  useEffect(() => { setSelectedTime(null); }, [date]);
  const confirm = async () => {
    if (!bookingId || !date || !selectedTime) { setError("Selecciona uma nova data e horário disponível."); return; }
    setLoading(true); setError(null);
    try {
      await bookingsApi.reschedule(bookingId, date, selectedTime);
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível reagendar a reserva."); }
    finally { setLoading(false); }
  };
  return <DesignScreen>
    <AppBar title="Reagendar reserva" back onBack={() => router.back()} />
    <Page>
      <Title>Escolhe um novo horário.</Title>
      {booking.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={booking.error ? errorMessage(booking.error, "Não foi possível carregar a reserva.") : null} onRetry={() => void booking.refetch()} />
      {details ? <Banner className="mt-4">{details.serviceName} · Actual: {details.date} às {details.startTime}</Banner> : null}
      <Input className="mt-4" label="Nova data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
      {slots.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={slots.error ? errorMessage(slots.error, "Não foi possível carregar os horários.") : null} onRetry={() => void slots.refetch()} />
      {!slots.isLoading && date && times.length === 0 ? <Banner className="mt-4">Não existem horários disponíveis nesta data.</Banner> : null}
      <View className="mt-4 flex-row flex-wrap gap-2">{times.map((time) => <Pressable key={time} accessibilityRole="button" accessibilityState={{ selected: selectedTime === time }} onPress={() => setSelectedTime(time)} className={`rounded-[12px] px-4 py-3 ${selectedTime === time ? "bg-primary" : "bg-soft"}`}><Text className={selectedTime === time ? "font-semibold text-surface" : "font-semibold text-ink"}>{time}</Text></Pressable>)}</View>
      <ErrorMessage message={error} />
      <Banner className="mt-4">O horário actual mantém-se até a alteração ser guardada.</Banner>
      <PrimaryButton label={loading ? "A guardar…" : "Confirmar novo horário"} className="mt-4" disabled={loading || !selectedTime || booking.isLoading || !details} onPress={confirm} />
      <SecondaryButton label="Manter horário actual" className="mt-3" disabled={loading} onPress={() => router.back()} />
    </Page>
  </DesignScreen>;
}
