import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { AppBar, Banner, Body, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage, Input } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { canReviewBooking } from "../../../shared/utils/bookings";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, reviewsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";

const STARS = [1, 2, 3, 4, 5];

export default function ClientAvaliarServico() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const queryClient = useQueryClient();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const available = Boolean(data && canReviewBooking(data.status, Boolean(data.review)));

  const submit = async () => {
    if (!bookingId || !data || !canReviewBooking(data.status, Boolean(data.review)) || comment.trim().length < 5) {
      setError("Só podes avaliar uma reserva concluída. Escreve pelo menos 5 caracteres.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await reviewsApi.create({ bookingId, rating, comment: comment.trim() });
      await queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      await queryClient.invalidateQueries({ queryKey: ["providers"] });
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível publicar a avaliação."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Avaliar serviço" back onBack={() => router.back()} />
      <Page>
        <Title>Como foi o teu cuidado?</Title>
        {booking.isLoading ? <ActivityIndicator className="mt-4" /> : null}
        <ErrorMessage
          message={booking.error ? errorMessage(booking.error, "Não foi possível carregar a reserva.") : (!bookingId ? "A reserva não foi identificada." : null)}
          onRetry={() => void booking.refetch()}
        />
        <Body className="mt-2 text-muted">{data ? `${data.serviceName} · ${data.date}` : "Reserva seleccionada"}</Body>

        {data && !available ? (
          <Banner className="mt-4">
            {data.review
              ? "Esta reserva já foi avaliada."
              : "A avaliação fica disponível depois de o profissional marcar o serviço como concluído."}
          </Banner>
        ) : null}

        {available ? (
          <>
            <Text className="mt-6 text-center text-[15px] font-semibold text-ink">Escolhe uma classificação</Text>
            <View className="mt-2 flex-row justify-center gap-1">
              {STARS.map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
                  accessibilityState={{ selected: value <= rating }}
                  onPress={() => setRating(value)}
                  className="p-1"
                >
                  <Text style={{ color: value <= rating ? "#B85C38" : "#A8A29E", fontSize: 30 }}>★</Text>
                </Pressable>
              ))}
            </View>
            <Input
              className="mt-5"
              label="A tua experiência"
              value={comment}
              onChangeText={(value) => { setComment(value); setError(null); }}
              placeholder="Escreve pelo menos 5 caracteres"
              multiline
            />
            <Banner className="mt-4">Só clientes com serviço concluído podem avaliar.</Banner>
          </>
        ) : null}

        <ErrorMessage message={error} />
        <PrimaryButton
          label={loading ? "A publicar…" : "Publicar avaliação"}
          className="mt-4"
          disabled={loading || !available || !bookingId || comment.trim().length < 5}
          onPress={submit}
        />
      </Page>
    </DesignScreen>
  );
}
