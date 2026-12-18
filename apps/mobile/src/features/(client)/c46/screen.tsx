import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingModalityLabel, bookingStatusLabel } from "../../../shared/utils/bookings";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientConfirmarContratacao() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  return <DesignScreen>
    <AppBar title="Contratação criada" back onBack={() => router.replace(routeFor("C22"))} />
    <Page>
      {booking.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
      <ErrorMessage message={booking.error ? errorMessage(booking.error, "Não foi possível carregar a reserva.") : (!bookingId ? "A reserva não foi identificada." : null)} onRetry={() => void booking.refetch()} />
      {data ? <>
        <Banner>
          {data.status === "pending"
            ? "Pedido enviado · Aguarda confirmação do profissional"
            : `${bookingStatusLabel(data.status)} · ${data.reference}`}
        </Banner>
        <Title className="mt-4">{data.serviceName === "Serviço sob demanda" ? "Serviço contratado" : data.serviceName}</Title>
        <Text className="mt-3 text-[15px] text-muted font-body">{data.providerName} · {bookingModalityLabel(data.modality)} · {data.date} · {data.startTime}</Text>
        <View className="mt-5"><Card>
          <View className="flex-row justify-between py-1"><Text className="text-[13px] text-muted font-body">Valor do serviço</Text><Text className="text-[15px] font-body-bold text-ink">{(data.quote?.totalKz ?? 0).toLocaleString("pt-AO")} Kz</Text></View>
          <View className="flex-row justify-between py-1"><Text className="text-[13px] text-muted font-body">Referência</Text><Text className="text-[15px] font-body-bold text-ink">{data.reference}</Text></View>
        </Card></View>
        <Banner className="mt-4">O acerto do serviço é feito directamente entre cliente e profissional, fora da aplicação.</Banner>
        <PrimaryButton label="Ver reserva" className="mt-5" onPress={() => router.push({ pathname: String(routeFor("C26")), params: { bookingId } })} />
      </> : null}
    </Page>
  </DesignScreen>;
}
