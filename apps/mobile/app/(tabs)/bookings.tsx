import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, EmptyState, ErrorState, Loading, Money, Screen } from "../../src/components/ui";
import { api, queryString } from "../../src/lib/api";
import { longDate } from "../../src/lib/date";
import type { Booking } from "../../src/lib/types";

const filters = [
  { value: undefined, label: "Todas" },
  { value: "pending", label: "Pendentes" },
  { value: "confirmed", label: "Confirmadas" },
  { value: "completed", label: "Concluídas" },
  { value: "cancelled", label: "Canceladas" },
] as const;

export default function BookingsScreen() {
  const [status, setStatus] = useState<string | undefined>();
  const bookings = useQuery({
    queryKey: ["bookings", status],
    queryFn: () => api<Booking[]>(`/bookings${queryString({ status })}`),
  });

  return (
    <Screen>
      <View className="px-6 pt-5">
        <Text className="text-[28px] font-bold text-ink">Reservas</Text>
        <Text className="mt-1 text-[15px] text-muted">Acompanha os teus serviços.</Text>
      </View>
      <View className="mt-5 px-6">
        <Pressable
          onPress={() => router.push("/(tabs)")}
          className="mb-5 flex-row items-center justify-between rounded-card border border-primary bg-primary-light p-4"
        >
          <Text className="text-[15px] font-semibold text-primary">Reservar um novo serviço</Text>
          <Text className="text-[20px] text-primary">›</Text>
        </Pressable>
      </View>

      <View className="px-6">
        <View className="flex-row flex-wrap gap-2">
          {filters.map((filter) => (
            <Pressable
              key={filter.label}
              onPress={() => setStatus(filter.value)}
              className={`rounded-full border px-3 py-2 ${status === filter.value ? "border-primary bg-primary" : "border-line bg-white"}`}
            >
              <Text className={`text-[12px] font-semibold ${status === filter.value ? "text-white" : "text-muted"}`}>
                {filter.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="mt-5">
          {bookings.isLoading ? (
            <Loading />
          ) : bookings.isError ? (
            <ErrorState message="Não foi possível carregar as reservas." retry={() => void bookings.refetch()} />
          ) : (bookings.data ?? []).length === 0 ? (
            <EmptyState
              title="Sem reservas"
              message={status ? "Nenhuma reserva com este estado." : "Quando reservares um serviço, aparece aqui."}
              action={{ label: "Descobrir serviços", onPress: () => router.replace("/(tabs)") }}
            />
          ) : null}

          {(bookings.data ?? []).map((booking) => (
            <Card key={booking.id} onPress={() => router.push(`/bookings/${booking.id}`)}>
              <View className="flex-row justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-[16px] font-bold text-ink" numberOfLines={2}>{booking.serviceName}</Text>
                  <Text className="mt-1 text-[13px] text-muted">{booking.providerName}</Text>
                </View>
                <Badge label={booking.status} tone={booking.status === "confirmed" ? "success" : booking.status === "cancelled" ? "danger" : "neutral"} />
              </View>
              <Text className="mt-3 text-[13px] text-ink">{longDate(booking.date)} · {booking.startTime}–{booking.endTime}</Text>
              <View className="mt-2 flex-row justify-between">
                <Text className="text-[12px] text-muted">Ref. {booking.reference}</Text>
                <Money amountKz={booking.quote.totalKz} />
              </View>
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  );
}
