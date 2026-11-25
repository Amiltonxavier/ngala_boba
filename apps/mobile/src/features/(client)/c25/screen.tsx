import { Text, View } from "react-native";
import { router } from "expo-router";
import { ActivityIndicator } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useSessionStore } from "../../../store/sessionStore";

export default function ClientAsMinhasReservas() {
  const token = useSessionStore((state) => state.accessToken);
  const bookings = useApiQuery(["bookings"], () => bookingsApi.list(), { enabled: Boolean(token) });
  const upcoming = bookings.data?.filter((booking) => ["pending", "confirmed", "in_progress"].includes(booking.status)) ?? [];
  return (
    <DesignScreen tabBar={<TabBar active="C25" />}>
      <AppBar title="As minhas reservas" />
      <Page>
        <Title>Os teus próximos cuidados.</Title>

        <View className="mt-4">
          <Segmented items={["Próximas", "Histórico"]} active="Próximas" />
        </View>

        {bookings.isLoading ? <ActivityIndicator className="mt-5" /> : null}
        <ErrorMessage message={bookings.error instanceof Error ? bookings.error.message : null} />
        {!token ? <Banner className="mt-4">Inicia sessão para consultar as tuas reservas.</Banner> : null}
        {token && !bookings.isLoading && upcoming.length === 0 ? <Banner className="mt-4">Ainda não tens reservas próximas.</Banner> : null}
        {upcoming.map((booking) => <View className="mt-4" key={booking.id}>
          <Card onPress={() => router.push(routeFor("C26"))}>
            <Text className="text-[17px] font-bold text-ink">{booking.serviceName}</Text>
            <Text className="mt-2 text-[13px] text-muted">{booking.providerName} · {booking.startTime} · {booking.date}</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">{booking.paymentStatus === "paid" ? "Pago" : "Pagamento pendente"} · {booking.quote.totalKz.toLocaleString("pt-AO")} Kz</Text>
          </Card>
        </View>)}

        <PrimaryButton
          label="Ver detalhes da reserva"
          className="mt-1"
          onPress={() => router.push(routeFor("C26"))}
        />

        <View className="mt-4">
          <RowLink
            title="Histórico de serviços"
            subtitle="Consultar concluídos e cancelados"
            onPress={() => router.push(routeFor("C32"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
