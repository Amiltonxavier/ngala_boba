import { useState } from "react";
import { Text, View } from "react-native";
import { Skeleton, SkeletonList } from "../../../shared/components/Skeleton";
import { router } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, SecondaryButton, Segmented, Title } from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingStatusLabel } from "../../../shared/utils/bookings";
import { useSessionStore } from "../../../store/sessionStore";

const views = ["Próximas", "Histórico"] as const;
const viewFor = (label: (typeof views)[number]) => (label === "Histórico" ? "history" : "upcoming");

export default function ClientAsMinhasReservas() {
  const token = useSessionStore((state) => state.accessToken);
  const [active, setActive] = useState<(typeof views)[number]>("Próximas");
  const view = viewFor(active);
  const bookings = usePaginatedQuery(["bookings", view], (page) => bookingsApi.list({ view }, page), { enabled: Boolean(token) });
  return (
    <DesignScreen>
      <AppBar title="As minhas reservas" />
      <Page>
        <Title>Os teus próximos cuidados.</Title>

        <View className="mt-4">
          <Segmented items={[...views]} active={active} onChange={(item) => setActive(item as (typeof views)[number])} />
        </View>

        {bookings.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={bookings.error ? errorMessage(bookings.error, "Não foi possível carregar as reservas.") : null}
          onRetry={() => void bookings.refetch()}
        />
        {!token ? <Banner className="mt-4">Inicia sessão para consultar as tuas reservas.</Banner> : null}
        {token && !bookings.isLoading && !bookings.error && bookings.items.length === 0 ? (
          <Banner className="mt-4">
            {view === "upcoming" ? "Ainda não tens reservas próximas." : "Ainda não tens reservas no histórico."}
          </Banner>
        ) : null}
        {bookings.items.map((booking) => <View className="mt-4" key={booking.id}>
          <Card onPress={() => router.push({ pathname: String(routeFor("C26")), params: { bookingId: booking.id } })}>
            <Text className="text-[17px] font-bold text-ink">{booking.serviceName}</Text>
            <Text className="mt-2 text-[13px] text-muted">{booking.providerName} · {booking.startTime} · {booking.date}</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">{booking.quote.totalKz.toLocaleString("pt-AO")} Kz · {bookingStatusLabel(booking.status)}</Text>
          </Card>
        </View>)}

        {bookings.hasMore ? <SecondaryButton
          label={bookings.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
          className="mt-1"
          disabled={bookings.isFetchingNextPage}
          onPress={bookings.loadMore}
        /> : null}
      </Page>
    </DesignScreen>
  );
}
