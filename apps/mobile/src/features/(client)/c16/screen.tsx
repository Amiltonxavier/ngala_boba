import { useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Eyebrow, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { bookingsApi, catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useSessionStore } from "../../../store/sessionStore";
import { useNow } from "../../../shared/hooks/useNow";
import { slotHasPassed } from "../../../shared/utils/availability";
import { routeFor } from "../../../shared/constants/design/routes";
import { ApiError } from "../../../shared/utils/envelope";
import { Skeleton } from "../../../shared/components/Skeleton";
import { errorMessage } from "../../../shared/utils/errors";

export default function ClientResumoReserva() {
  const { serviceId, providerId, date, startTime } = useLocalSearchParams<{ serviceId?: string; providerId?: string; date?: string; startTime?: string }>();
  const token = useSessionStore((state) => state.accessToken);
  const service = useApiQuery(["services", serviceId], () => catalogApi.service(serviceId!), { enabled: Boolean(serviceId) });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const now = useNow();
  const expired = Boolean(date && startTime && slotHasPassed(date, startTime, now));
  const canSubmit = Boolean(token && serviceId && providerId && date && startTime && service.data && !expired);

  const confirmBooking = async () => {
    if (!canSubmit) {
      setError(token ? "Volta à pesquisa e selecciona um serviço e horário disponíveis." : "Inicia sessão para confirmar a reserva.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const booking = await bookingsApi.create({ serviceId: serviceId!, providerId: providerId!, date: date!, startTime: startTime!, modality: "salon", addonIds: [] }, idempotencyKey);
      router.replace({ pathname: String(routeFor("C18")), params: { bookingId: booking.id } });
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "BOOKING_SLOT_UNAVAILABLE") {
        setError("Este horário já não está disponível. Volta atrás e escolhe outro horário.");
      } else if (cause instanceof ApiError && cause.code === "IDEMPOTENCY_CONFLICT") {
        setError("Esta tentativa de reserva já foi usada com outros dados. Recarrega e tenta novamente.");
      } else {
        setError(errorMessage(cause, "Não foi possível criar a reserva."));
      }
    } finally {
      setLoading(false);
    }
  };

  return <DesignScreen>
    <AppBar title="Resumo da reserva" back onBack={() => router.back()} />
    <Page>
      <Eyebrow>RESERVA · PASSO 2 DE 2</Eyebrow>
      <Title className="mt-4">Está tudo certo?</Title>
      {service.isLoading ? (
        <View className="mt-4 gap-3">
          <Skeleton height={20} width="60%" />
          <Skeleton height={14} width="40%" />
          <Skeleton height={80} />
        </View>
      ) : null}
      <ErrorMessage message={service.error instanceof Error ? service.error.message : null} onRetry={() => void service.refetch()} />
      {service.data ? <>
        <View className="mt-5"><Card>
          <Text className="text-[16px] font-body-bold text-ink">{service.data.name}</Text>
          <Text className="mt-2 text-[13px] text-muted font-body">{service.data.provider.displayName} · No estabelecimento</Text>
          <Text className="mt-2 text-[18px] font-heading text-primary">{date} · {startTime} · {service.data.durationMinutes} min</Text>
        </Card></View>
        <Card className="mt-3">
          <View className="flex-row justify-between py-1"><Text className="text-[13px] text-muted font-body">Serviço</Text><Text className="text-[15px] font-body-bold text-ink">{service.data.priceKz.toLocaleString("pt-AO")} Kz</Text></View>
          <View className="flex-row justify-between py-1"><Text className="text-[13px] text-muted font-body">Total do serviço</Text><Text className="text-[15px] font-body-bold text-ink">{service.data.priceKz.toLocaleString("pt-AO")} Kz</Text></View>
        </Card>
        <Banner className="mt-4">A reserva não inclui pagamento na aplicação. O horário será confirmado pelo profissional.</Banner>
      </> : null}
      {expired ? <Banner className="mt-4">Este horário já passou. Volta atrás e escolhe outro horário.</Banner> : null}
      <ErrorMessage message={error} />
      <PrimaryButton label={loading ? "A criar reserva…" : "Confirmar reserva"} className="mt-5" loading={loading} disabled={loading || !canSubmit} onPress={confirmBooking} />
    </Page>
  </DesignScreen>;
}
