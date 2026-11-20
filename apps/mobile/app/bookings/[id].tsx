import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BackLink, Badge, Button, Card, Divider, ErrorState, Field, Loading, Money, Screen,
} from "../../src/components/ui";
import { api, ApiError } from "../../src/lib/api";
import { addDays, isoDate, longDate } from "../../src/lib/date";
import type { Booking } from "../../src/lib/types";

interface BookingDetail extends Booking {
  description: string;
  items: { id: string; name: string; priceKz: number }[];
  history: { id: string; fromStatus: string | null; toStatus: string; note: string | null; createdAt: string }[];
  payment: { status: string; method: string; amountKz: number; reference: string } | null;
  review: { rating: number; comment: string } | null;
}

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState(isoDate(addDays(2)));
  const [rescheduleTime, setRescheduleTime] = useState("09:00");
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const booking = useQuery({
    queryKey: ["booking", id],
    queryFn: () => api<BookingDetail>(`/bookings/${id}`),
    enabled: Boolean(id),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["booking", id] });
    void queryClient.invalidateQueries({ queryKey: ["bookings"] });
  };

  const cancel = useMutation({
    mutationFn: () => api<Booking>(`/bookings/${id}/cancel`, { method: "PATCH", body: { reason: reason || undefined } }),
    onSuccess: () => { setError(null); refresh(); },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível cancelar."),
  });

  const reschedule = useMutation({
    mutationFn: () => api<Booking>(`/bookings/${id}/reschedule`, { method: "PATCH", body: { date: rescheduleDate, startTime: rescheduleTime } }),
    onSuccess: () => { setError(null); refresh(); },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível reagendar."),
  });

  const review = useMutation({
    mutationFn: () => api<unknown>("/reviews", {
      method: "POST",
      body: { bookingId: id, rating: Number(rating), comment },
    }),
    onSuccess: () => { setComment(""); setError(null); refresh(); },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível enviar a avaliação."),
  });

  if (booking.isLoading) return <Screen><Loading /></Screen>;
  if (booking.isError || !booking.data) {
    return <Screen><BackLink /><ErrorState message="Não foi possível carregar a reserva." retry={() => void booking.refetch()} /></Screen>;
  }

  const item = booking.data;
  const canCancel = ["pending", "confirmed", "in_progress"].includes(item.status);
  const canReschedule = ["pending", "confirmed"].includes(item.status);
  const canReview = item.status === "completed" && !item.review;

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-2">
        <View className="flex-row justify-between">
          <Text className="flex-1 pr-3 text-[25px] font-bold text-ink">{item.serviceName}</Text>
          <Badge label={item.status} />
        </View>
        <Text className="mt-1 text-[14px] text-muted">{item.providerName} · Ref. {item.reference}</Text>

        <Card className="mt-5">
          <Text className="text-[15px] font-semibold text-ink">{longDate(item.date)}</Text>
          <Text className="mt-1 text-[15px] text-muted">{item.startTime} – {item.endTime}</Text>
          <Divider />
          {(item.items ?? []).map((line) => (
            <View key={line.id} className="mb-1 flex-row justify-between">
              <Text className="text-[14px] text-ink">{line.name}</Text>
              <Money amountKz={line.priceKz} />
            </View>
          ))}
          <Divider />
          <View className="flex-row justify-between">
            <Text className="text-[15px] font-bold text-ink">Total</Text>
            <Money amountKz={item.quote.totalKz} className="text-[17px]" />
          </View>
          <Text className="mt-2 text-[12px] text-muted">
            Comissão {item.quote.commissionKz} Kz · Taxa {item.quote.platformFeeKz} Kz
          </Text>
        </Card>

        {item.payment ? (
          <Card>
            <Text className="text-[15px] font-semibold text-ink">Pagamento</Text>
            <Text className="mt-1 text-[14px] text-muted">
              {item.payment.method === "cash" ? "Dinheiro no local" : "Multicaixa Express"} · {item.payment.status}
            </Text>
            <Text className="text-[13px] text-muted">Ref. {item.payment.reference}</Text>
          </Card>
        ) : null}

        {item.review ? (
          <Card>
            <Text className="text-[15px] font-semibold text-ink">A tua avaliação</Text>
            <Text className="mt-1 text-[14px] text-gold">{"★".repeat(item.review.rating)}</Text>
            <Text className="mt-1 text-[14px] text-muted">{item.review.comment}</Text>
          </Card>
        ) : null}

        {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}

        {canReview ? (
          <Card>
            <Text className="mb-3 text-[16px] font-bold text-ink">Avaliar serviço</Text>
            <View className="mb-3 flex-row gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <Button
                  key={value}
                  label={String(value)}
                  variant={rating === String(value) ? "primary" : "outline"}
                  className="min-h-[42px] flex-1 px-0"
                  onPress={() => setRating(String(value))}
                />
              ))}
            </View>
            <Field label="Comentário" value={comment} onChangeText={setComment} multiline placeholder="Como foi a experiência?" />
            <Button label="Enviar avaliação" disabled={comment.trim().length < 5} loading={review.isPending} onPress={() => review.mutate()} />
          </Card>
        ) : null}

        {canReschedule ? (
          <Card>
            <Text className="mb-3 text-[16px] font-bold text-ink">Reagendar</Text>
            <Field label="Nova data (AAAA-MM-DD)" value={rescheduleDate} onChangeText={setRescheduleDate} />
            <Field label="Novo horário (HH:MM)" value={rescheduleTime} onChangeText={setRescheduleTime} />
            <Button label="Guardar novo horário" variant="outline" loading={reschedule.isPending} onPress={() => reschedule.mutate()} />
          </Card>
        ) : null}

        {canCancel ? (
          <Card>
            <Field label="Motivo (opcional)" value={reason} onChangeText={setReason} placeholder="Porque cancelaste?" />
            <Button label="Cancelar reserva" variant="outline" loading={cancel.isPending} onPress={() => cancel.mutate()} />
          </Card>
        ) : null}

        {(item.history ?? []).length > 0 ? (
          <View className="mt-4">
            <Text className="mb-2 text-[16px] font-bold text-ink">Histórico</Text>
            {item.history.map((entry) => (
              <View key={entry.id} className="mb-2 flex-row justify-between">
                <Text className="text-[13px] text-muted">{entry.toStatus.replaceAll("_", " ")}</Text>
                <Text className="text-[12px] text-muted">{entry.createdAt.slice(0, 10)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
