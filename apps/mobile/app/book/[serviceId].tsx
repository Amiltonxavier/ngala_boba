import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BackLink,
  Badge,
  Button,
  Card,
  Divider,
  ErrorState,
  Loading,
  Money,
  Screen,
} from "../../src/components/ui";
import { api, ApiError, queryString } from "../../src/lib/api";
import { addDays, dayNumber, isoDate, longDate, monthLabel, weekday } from "../../src/lib/date";
import type { Booking, Service, Slot } from "../../src/lib/types";

interface PaymentResult {
  bookingId: string;
  method: string;
  status: string;
  amountKz: number;
}

const modalityLabels: Record<string, string> = {
  salon: "No salão",
  home: "Ao domicílio",
  agreed: "Local combinado",
};

const days = Array.from({ length: 14 }, (_, index) => isoDate(addDays(index + 1)));

function newKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function BookScreen() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();
  const bookingKey = useRef(newKey("booking")).current;
  const paymentKey = useRef(newKey("payment")).current;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [date, setDate] = useState(days[0]);
  const [startTime, setStartTime] = useState<string | null>(null);
  const [modality, setModality] = useState<string | null>(null);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [manualTime, setManualTime] = useState("09:00");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "multicaixa_express">("cash");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [payment, setPayment] = useState<PaymentResult | null>(null);

  const service = useQuery({
    queryKey: ["service", serviceId],
    queryFn: () => api<Service>(`/services/${serviceId}`, { auth: false }),
    enabled: Boolean(serviceId),
  });

  const item = service.data;
  const providerId = item?.provider?.id;

  const slots = useQuery({
    queryKey: ["slots", providerId, serviceId, date],
    queryFn: () =>
      api<Slot[]>(
        `/availability/slots${queryString({ providerId, serviceId, date })}`,
        { auth: false },
      ),
    enabled: Boolean(providerId && serviceId && date),
  });

  const chosenModality = modality ?? item?.modalities[0] ?? "salon";
  const chosenTime = providerId ? startTime : manualTime;
  const selectedAddons = useMemo(() => (item?.addons ?? []).filter((addon) => addonIds.includes(addon.id)), [item, addonIds]);
  const previewTotal =
    (item?.priceKz ?? 0) + selectedAddons.reduce((sum, addon) => sum + addon.priceKz, 0) +
    (chosenModality === "salon" ? 0 : item?.travelFeeKz ?? 0);

  const createBooking = useMutation({
    mutationFn: () => {
      if (!item || !chosenTime) throw new Error("Escolhe um horário.");
      return api<Booking>("/bookings", {
        method: "POST",
        key: bookingKey,
        body: {
          serviceId: item.id,
          providerId,
          date,
          startTime: chosenTime,
          modality: chosenModality as "salon" | "home" | "agreed",
          addonIds,
        },
      });
    },
    onSuccess: (result) => {
      setBooking(result);
      setError(null);
      setStep(3);
    },
    onError: (failure) => setError(failure instanceof ApiError || failure instanceof Error ? failure.message : "Não foi possível criar a reserva."),
  });

  const createPayment = useMutation({
    mutationFn: () =>
      api<PaymentResult>("/payments", {
        method: "POST",
        key: paymentKey,
        body: { bookingId: booking!.id, method: paymentMethod, phone: paymentMethod === "multicaixa_express" ? phone : undefined },
      }),
    onSuccess: (result) => {
      setPayment(result);
      setError(null);
      setStep(4);
    },
    onError: (failure) => setError(failure instanceof ApiError || failure instanceof Error ? failure.message : "Não foi possível registar o pagamento."),
  });

  if (service.isLoading) return <Screen><Loading /></Screen>;
  if (service.isError || !item) {
    return <Screen><BackLink /><ErrorState message="Não foi possível carregar o serviço." retry={() => void service.refetch()} /></Screen>;
  }

  if (step === 4 && booking) {
    return (
      <Screen>
        <View className="px-6 pt-10">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-[#E7F4ED]">
            <Text className="text-[40px] text-success">✓</Text>
          </View>
          <Text className="mt-6 text-[28px] font-bold text-ink">Reserva confirmada</Text>
          <Text className="mt-2 text-[15px] text-muted">
            Referência {booking.reference}. Enviamos os detalhes ao profissional.
          </Text>
        </View>
        <View className="px-6 pt-6">
          <Card>
            <Text className="text-[16px] font-bold text-ink">{item.name}</Text>
            <Text className="mt-1 text-[14px] text-muted">{booking.providerName}</Text>
            <Divider />
            <Text className="text-[14px] text-ink">{longDate(booking.date)} · {booking.startTime}–{booking.endTime}</Text>
            <Text className="mt-1 text-[14px] text-muted">{modalityLabels[booking.modality] ?? booking.modality}</Text>
            <Divider />
            <View className="flex-row justify-between">
              <Text className="text-[14px] text-muted">Total</Text>
              <Money amountKz={booking.quote.totalKz} />
            </View>
            <Text className="mt-1 text-[13px] text-muted">
              {payment?.status === "paid" ? "Pagamento confirmado" : "Pagamento em dinheiro no dia do serviço"}
            </Text>
          </Card>
          <Button label="Ver as minhas reservas" className="mt-4" onPress={() => router.replace("/(tabs)/bookings")} />
          <Button label="Voltar ao início" variant="ghost" className="mt-2" onPress={() => router.replace("/(tabs)")} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-2">
        <Text className="text-[13px] font-semibold uppercase tracking-[2px] text-gold">Reserva · passo {step} de 3</Text>
        <Text className="mt-1 text-[25px] font-bold text-ink">{item.name}</Text>

        {step === 1 ? (
          <View className="mt-6">
            <Text className="mb-3 text-[16px] font-bold text-ink">Data</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {days.map((day) => (
                <Pressable
                  key={day}
                  onPress={() => {
                    setDate(day);
                    setStartTime(null);
                  }}
                  className={`mr-2 w-[66px] items-center rounded-2xl border py-3 ${date === day ? "border-primary bg-primary" : "border-line bg-white"}`}
                >
                  <Text className={`text-[11px] capitalize ${date === day ? "text-white" : "text-muted"}`}>
                    {weekday(day).slice(0, 3)}
                  </Text>
                  <Text className={`mt-1 text-[20px] font-bold ${date === day ? "text-white" : "text-ink"}`}>
                    {dayNumber(day)}
                  </Text>
                  <Text className={`text-[11px] ${date === day ? "text-white" : "text-muted"}`}>
                    {monthLabel(day)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text className="mb-3 mt-7 text-[16px] font-bold text-ink">Modalidade</Text>
            <View className="flex-row flex-wrap gap-2">
              {item.modalities.map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setModality(value)}
                  className={`rounded-full border px-4 py-2 ${chosenModality === value ? "border-primary bg-primary" : "border-line bg-white"}`}
                >
                  <Text className={`text-[13px] font-semibold ${chosenModality === value ? "text-white" : "text-muted"}`}>
                    {modalityLabels[value] ?? value}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text className="mb-3 mt-7 text-[16px] font-bold text-ink">Horário</Text>
            {providerId ? (
              slots.isLoading ? (
                <Loading />
              ) : slots.isError ? (
                <ErrorState message="Não foi possível carregar os horários." retry={() => void slots.refetch()} />
              ) : (slots.data ?? []).filter((slot) => slot.available).length === 0 ? (
                <Text className="text-[14px] text-muted">Sem horários disponíveis nesta data.</Text>
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  {(slots.data ?? []).map((slot) => (
                    <Pressable
                      key={slot.start}
                      disabled={!slot.available}
                      onPress={() => setStartTime(slot.start)}
                      className={`rounded-xl border px-4 py-3 ${startTime === slot.start ? "border-primary bg-primary" : "border-line bg-white"} ${!slot.available ? "opacity-40" : ""}`}
                    >
                      <Text className={`text-[14px] font-semibold ${startTime === slot.start ? "text-white" : "text-ink"}`}>
                        {slot.start}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )
            ) : (
              <TextInput
                value={manualTime}
                onChangeText={setManualTime}
                placeholder="09:00"
                className="rounded-2xl border border-line bg-white px-4 py-3 text-[15px] text-ink"
              />
            )}

            {item.addons.length > 0 ? (
              <View className="mt-7">
                <Text className="mb-3 text-[16px] font-bold text-ink">Extras</Text>
                {item.addons.map((addon) => {
                  const checked = addonIds.includes(addon.id);
                  return (
                    <Pressable
                      key={addon.id}
                      onPress={() => setAddonIds(checked ? addonIds.filter((id) => id !== addon.id) : [...addonIds, addon.id])}
                      className="mb-2 flex-row items-center rounded-2xl border border-line bg-white p-4"
                    >
                      <View className={`h-5 w-5 items-center justify-center rounded-md border ${checked ? "border-primary bg-primary" : "border-line"}`}>
                        {checked ? <Text className="text-[13px] text-white">✓</Text> : null}
                      </View>
                      <View className="ml-3 flex-1">
                        <Text className="text-[14px] font-semibold text-ink">{addon.name}</Text>
                        <Text className="text-[12px] text-muted">+{addon.durationMinutes} min</Text>
                      </View>
                      <Money amountKz={addon.priceKz} />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <Button
              label="Continuar"
              className="mt-8"
              disabled={!chosenTime}
              onPress={() => {
                setError(null);
                setStep(2);
              }}
            />
          </View>
        ) : null}

        {step === 2 ? (
          <View className="mt-6">
            <Text className="mb-3 text-[16px] font-bold text-ink">Resumo da reserva</Text>
            <Card>
              <Text className="text-[15px] text-muted">{longDate(date)} · {chosenTime}</Text>
              <Text className="mt-1 text-[15px] text-muted">{modalityLabels[chosenModality] ?? chosenModality}</Text>
              <Divider />
              <View className="flex-row justify-between">
                <Text className="text-[14px] text-ink">{item.name}</Text>
                <Money amountKz={item.priceKz} />
              </View>
              {selectedAddons.map((addon) => (
                <View key={addon.id} className="mt-1 flex-row justify-between">
                  <Text className="text-[14px] text-ink">{addon.name}</Text>
                  <Money amountKz={addon.priceKz} />
                </View>
              ))}
              {chosenModality !== "salon" && item.travelFeeKz > 0 ? (
                <View className="mt-1 flex-row justify-between">
                  <Text className="text-[14px] text-ink">Deslocação</Text>
                  <Money amountKz={item.travelFeeKz} />
                </View>
              ) : null}
              <Divider />
              <View className="flex-row justify-between">
                <Text className="text-[15px] font-bold text-ink">Subtotal</Text>
                <Money amountKz={previewTotal} className="text-[16px]" />
              </View>
              <Text className="mt-2 text-[12px] text-muted">
                A comissão da plataforma é calculada na confirmação e apresentada no detalhe da reserva.
              </Text>
            </Card>
            {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
            <Button label="Confirmar reserva" loading={createBooking.isPending} onPress={() => createBooking.mutate()} />
            <Button label="Voltar" variant="ghost" className="mt-2" onPress={() => setStep(1)} />
          </View>
        ) : null}

        {step === 3 && booking ? (
          <View className="mt-6">
            <Text className="mb-3 text-[16px] font-bold text-ink">Pagamento</Text>
            <Badge label={`reserva ${booking.reference}`} />
            <View className="mt-4">
              {(["cash", "multicaixa_express"] as const).map((method) => (
                <Pressable
                  key={method}
                  onPress={() => setPaymentMethod(method)}
                  className={`mb-2 flex-row items-center rounded-2xl border p-4 ${paymentMethod === method ? "border-primary bg-primary-light" : "border-line bg-white"}`}
                >
                  <View className={`h-5 w-5 rounded-full border-4 ${paymentMethod === method ? "border-primary" : "border-line"}`} />
                  <Text className="ml-3 text-[15px] font-semibold text-ink">
                    {method === "cash" ? "Dinheiro no local" : "Multicaixa Express"}
                  </Text>
                </Pressable>
              ))}
            </View>
            {paymentMethod === "multicaixa_express" ? (
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Número de telemóvel"
                keyboardType="phone-pad"
                className="mt-2 rounded-2xl border border-line bg-white px-4 py-3 text-[15px] text-ink"
              />
            ) : null}
            <View className="mt-5">
              <Card>
                <View className="flex-row justify-between">
                  <Text className="text-[15px] text-muted">Total a pagar</Text>
                  <Money amountKz={booking.quote.totalKz} className="text-[18px]" />
                </View>
              </Card>
            </View>
            {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
            <Button
              label="Concluir pagamento"
              loading={createPayment.isPending}
              disabled={paymentMethod === "multicaixa_express" && phone.trim().length < 9}
              onPress={() => createPayment.mutate()}
            />
            <Button label="Ver reservas" variant="ghost" className="mt-2" onPress={() => router.replace("/(tabs)/bookings")} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
