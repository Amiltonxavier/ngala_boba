import { useState } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Body, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { bookingsApi, reviewsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAvaliarServico() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data as { status?: string; serviceName?: string; date?: string } | undefined;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!bookingId || data?.status !== "completed" || comment.trim().length < 5) {
      setError("Só podes avaliar uma reserva concluída. Escreve pelo menos 5 caracteres.");
      return;
    }
    setLoading(true); setError(null);
    try {
      await reviewsApi.create({ bookingId, rating, comment: comment.trim() });
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível publicar a avaliação."); }
    finally { setLoading(false); }
  };
  return <DesignScreen>
    <AppBar title="Avaliar serviço" back onBack={() => router.back()} />
    <Page>
      <Title>Como foi o teu cuidado?</Title>
      {booking.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={booking.error instanceof Error ? booking.error.message : null} />
      <Body className="mt-2 text-muted">{data ? `${data.serviceName} · ${data.date}` : "Reserva seleccionada"}</Body>
      {data?.status !== "completed" ? <Banner className="mt-4">A avaliação fica disponível depois de o profissional marcar o serviço como concluído.</Banner> : <>
        <Text className="mt-6 text-center text-[15px] font-semibold text-ink">Escolhe uma classificação</Text>
        <Text className="mt-2 text-center">{[1, 2, 3, 4, 5].map((value) => <Text key={value} onPress={() => setRating(value)} style={{ color: value <= rating ? "#B85C38" : "#A8A29E", fontSize: 28 }}>{"★"}</Text>)}</Text>
        <Input className="mt-5" label="A tua experiência" value={comment} onChangeText={setComment} placeholder="Escreve pelo menos 5 caracteres" multiline />
        <Banner className="mt-4">Só clientes com serviço concluído podem avaliar.</Banner>
      </>}
      <ErrorMessage message={error} />
      <PrimaryButton label={loading ? "A publicar…" : "Publicar avaliação"} className="mt-4" disabled={loading || data?.status !== "completed" || !bookingId || comment.trim().length < 5} onPress={submit} />
    </Page>
  </DesignScreen>;
}
