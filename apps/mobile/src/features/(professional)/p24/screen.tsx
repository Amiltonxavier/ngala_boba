import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { NotificationTabBar } from "../../../shared/components/NotificationTabBar";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, type BookingSummary } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingStatusLabel } from "../../../shared/utils/bookings";
import { formatDateLabel } from "../../../shared/utils/availability";
import { formatKz } from "../../../shared/utils/services";

const SEGMENTS = ["Concluídos", "Cancelados"] as const;
type Segment = (typeof SEGMENTS)[number];

function isCancelled(booking: BookingSummary): boolean {
  return booking.status === "cancelled" || booking.status === "expired";
}

export default function ProfessionalHistoricoDeServicos() {
  const [segment, setSegment] = useState<Segment>("Concluídos");
  const history = usePaginatedQuery<BookingSummary>(
    ["bookings", "history"],
    ({ limit, cursor }) => bookingsApi.list({ view: "history" }, { limit, cursor }),
  );
  const bookings = history.items.filter((booking) =>
    segment === "Concluídos" ? booking.status === "completed" : isCancelled(booking),
  );

  return (
    <DesignScreen tabBar={<NotificationTabBar active="P14" />}>
      <AppBar title="Histórico de serviços" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        <Title>Trabalho que fica.</Title>

        <View className="mt-4">
          <Segmented
            items={[...SEGMENTS]}
            active={segment}
            onChange={(item) => setSegment(item as Segment)}
          />
        </View>

        {history.isLoading ? <ActivityIndicator className="mt-6" /> : null}

        {history.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(history.error, "Não foi possível carregar o histórico.")}
              onRetry={() => void history.refetch()}
            />
          </View>
        ) : null}

        {!history.isLoading && !history.error && bookings.length === 0 ? (
          <View className="mt-4 rounded-[16px] bg-soft p-4">
            <Text className="text-[14px] font-semibold text-primary">
              {segment === "Concluídos"
                ? "Ainda não há serviços concluídos."
                : "Ainda não há reservas canceladas."}
            </Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary">
              O histórico mostra as reservas concluídas e canceladas.
            </Text>
          </View>
        ) : null}

        <View className="mt-4">
          {bookings.map((booking) => (
            <Card
              key={booking.id}
              onPress={() =>
                router.push({ pathname: String(routeFor("P15")), params: { id: booking.id } })
              }
            >
              <View className="flex-row items-start justify-between gap-2">
                <Text className="flex-1 text-[17px] font-bold text-ink">{booking.serviceName}</Text>
                <Text className="text-[12px] font-semibold text-muted">
                  {bookingStatusLabel(booking.status)}
                </Text>
              </View>
              <Text className="mt-2 text-[13px] text-muted">
                {formatDateLabel(booking.date)} · {booking.customerName ?? "Cliente"}
              </Text>
              <Text className="mt-2 text-[15px] font-semibold text-primary">
                {formatKz(booking.quote.totalKz)} · {booking.startTime}–{booking.endTime}
              </Text>
            </Card>
          ))}
        </View>

        {history.hasMore ? (
          <RowLink
            title={history.isFetchingNextPage ? "A carregar…" : "Ver mais serviços"}
            subtitle={`${history.total} reservas no histórico`}
            onPress={history.loadMore}
          />
        ) : null}

        <RowLink
          className="mt-3"
          title="Voltar à agenda"
          subtitle="Reservas do dia"
          onPress={() => router.push(routeFor("P14"))}
        />
      </Page>
    </DesignScreen>
  );
}
