import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientConfirmarContratacao() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data as { reference?: string; status?: string; serviceName?: string; providerName?: string; date?: string; startTime?: string; quote?: { totalKz?: number } } | undefined;
  return <DesignScreen>
    <AppBar title="Contratação criada" back onBack={() => router.replace(routeFor("C22"))} />
    <Page>
      {booking.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={booking.error instanceof Error ? booking.error.message : (!bookingId ? "A reserva não foi identificada." : null)} />
      {data ? <>
        <Banner>{data.status === "confirmed" ? "Contratação confirmada" : "Pedido enviado · Aguarda confirmação do profissional"}</Banner>
        <Title className="mt-4">{data.serviceName}</Title>
        <Text className="mt-3 text-[15px] text-muted">{data.providerName} · {data.date} · {data.startTime}</Text>
        <View className="mt-5"><Card>
          <View className="flex-row justify-between py-1"><Text className="text-[14px] text-muted">Valor do serviço</Text><Text className="text-[15px] font-bold text-ink">{(data.quote?.totalKz ?? 0).toLocaleString("pt-AO")} Kz</Text></View>
          <View className="flex-row justify-between py-1"><Text className="text-[14px] text-muted">Referência</Text><Text className="text-[15px] font-bold text-ink">{data.reference}</Text></View>
        </Card></View>
        <Banner className="mt-4">O acerto do serviço é feito directamente entre cliente e profissional, fora da aplicação.</Banner>
        <PrimaryButton label="Ver reserva" className="mt-5" onPress={() => router.push({ pathname: String(routeFor("C26")), params: { bookingId } })} />
      </> : null}
    </Page>
  </DesignScreen>;
}
