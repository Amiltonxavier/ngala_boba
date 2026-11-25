import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDetalhesDaReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data as { reference: string; status: string; serviceName: string; description?: string; providerName: string; date: string; startTime: string; endTime: string; modality: string; quote: { totalKz: number }; freeCancellationAt: string } | undefined;
  return <DesignScreen>
    <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("C25"))} />
    <Page>
      {booking.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={booking.error instanceof Error ? booking.error.message : (!bookingId ? "A reserva não foi identificada." : null)} />
      {data ? <>
        <Banner>{data.status === "confirmed" ? "Reserva confirmada" : `Estado: ${data.status}`}</Banner>
        <Title className="mt-4">{data.serviceName}</Title>
        <Text className="mt-3 text-[15px] text-muted">{data.providerName} · {data.modality === "salon" ? "No estabelecimento" : data.modality}</Text>
        {data.description ? <Text className="mt-3 text-[14px] leading-[21px] text-muted">{data.description}</Text> : null}
        <View className="mt-5"><Card>
          <View className="flex-row justify-between py-1"><Text className="text-[14px] text-muted">Data e hora</Text><Text className="text-[15px] font-bold text-ink">{data.date} · {data.startTime}–{data.endTime}</Text></View>
          <View className="flex-row justify-between py-1"><Text className="text-[14px] text-muted">Valor do serviço</Text><Text className="text-[15px] font-bold text-ink">{data.quote.totalKz.toLocaleString("pt-AO")} Kz</Text></View>
          <View className="flex-row justify-between py-1"><Text className="text-[14px] text-muted">Referência</Text><Text className="text-[15px] font-bold text-ink">{data.reference}</Text></View>
        </Card></View>
        <Banner className="mt-4">O acerto do serviço é feito directamente entre cliente e profissional, fora da aplicação.</Banner>
        {!["cancelled", "completed", "expired"].includes(data.status) ? <>
          <SecondaryButton label="Reagendar" className="mt-4" onPress={() => router.push({ pathname: String(routeFor("C51")), params: { bookingId } })} />
          <SecondaryButton label="Cancelar reserva" className="mt-3" onPress={() => router.push({ pathname: String(routeFor("C37")), params: { bookingId } })} />
        </> : null}
      </> : null}
      <PrimaryButton label="Voltar às reservas" className="mt-5" onPress={() => router.replace(routeFor("C25"))} />
    </Page>
  </DesignScreen>;
}
