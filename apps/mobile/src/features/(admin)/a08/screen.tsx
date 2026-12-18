import { colors } from "../../../theme/tokens";
import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Banner, Body, Card, DesignScreen, Page, RowLink, Segmented, Title, Icon } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminBookingRow, type AdminRequestRow } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingStatusLabel } from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";

const MODES = ["Reservas", "Pedidos"] as const;
const BOOKING_FILTERS = ["Confirmadas", "Concluídas", "Canceladas"] as const;
const BOOKING_STATUS = { Confirmadas: "confirmed", Concluídas: "completed", Canceladas: "cancelled" } as const;
const REQUEST_FILTERS = ["Em aberto", "Concluídos"] as const;

const dateLabel = (value: string) =>
  new Date(value).toLocaleString("pt-AO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminReservasDaPlataforma() {
  const [mode, setMode] = useState<(typeof MODES)[number]>("Reservas");
  const [bookingFilter, setBookingFilter] = useState<(typeof BOOKING_FILTERS)[number]>("Confirmadas");
  const [requestFilter, setRequestFilter] = useState<(typeof REQUEST_FILTERS)[number]>("Em aberto");

  const bookings = usePaginatedQuery<AdminBookingRow>(
    ["admin", "bookings", bookingFilter],
    ({ limit, cursor }) => adminApi.bookings({ limit, cursor, status: BOOKING_STATUS[bookingFilter] }),
    { enabled: mode === "Reservas" },
  );
  const requests = usePaginatedQuery<AdminRequestRow>(
    ["admin", "requests", requestFilter],
    ({ limit, cursor }) => adminApi.requests({ limit, cursor, status: requestFilter === "Em aberto" ? "open" : "closed" }),
    { enabled: mode === "Pedidos" },
  );

  return (
    <DesignScreen>
      <AppBar title="Reservas e pedidos" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Cada serviço acompanhado.</Title>

        <View className="mt-4">
          <Segmented items={[...MODES]} active={mode} onChange={(value) => setMode(value as (typeof MODES)[number])} />
        </View>

        {mode === "Reservas" ? (
          <>
            <View className="mt-3">
              <Segmented
                items={[...BOOKING_FILTERS]}
                active={bookingFilter}
                onChange={(value) => setBookingFilter(value as (typeof BOOKING_FILTERS)[number])}
              />
            </View>
            {bookings.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
            {bookings.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(bookings.error, "Não foi possível carregar as reservas.")}
                  onRetry={() => void bookings.refetch()}
                />
              </View>
            ) : null}
            {!bookings.isLoading && !bookings.error && bookings.items.length === 0 ? (
              <Body className="mt-4 text-muted">Sem reservas neste estado.</Body>
            ) : null}
            <View className="mt-4">
              {bookings.items.map((booking) => (
                <Card
                  key={booking.id}
                  onPress={() => router.push({ pathname: "/admin/booking" as string, params: { id: booking.id } })}
                >
                  <View className="flex-row items-start justify-between">
                    <Text className="flex-1 pr-3 text-[13px] font-body-semibold text-primary">
                      {booking.reference} · {bookingStatusLabel(booking.status)}
                    </Text>
                    <Icon name="chevronRight" size={20} tint={colors.muted} />
                  </View>
                  <Text className="mt-2 text-[15px] text-ink font-body">
                    {booking.customer?.fullName ?? "Cliente"} → {booking.provider?.displayName ?? "Profissional"}
                  </Text>
                  <Text className="mt-1 text-[13px] text-muted font-body">{dateLabel(booking.startsAt)}</Text>
                  <Text className="mt-2 text-[15px] font-body-bold text-primary">{formatKz(Number(booking.totalKz))}</Text>
                </Card>
              ))}
            </View>
            {bookings.hasMore ? (
              <RowLink
                title={bookings.isFetchingNextPage ? "A carregar…" : "Ver mais reservas"}
                subtitle={`${bookings.total} registos`}
                onPress={bookings.loadMore}
              />
            ) : null}
          </>
        ) : (
          <>
            <View className="mt-3">
              <Segmented
                items={[...REQUEST_FILTERS]}
                active={requestFilter}
                onChange={(value) => setRequestFilter(value as (typeof REQUEST_FILTERS)[number])}
              />
            </View>
            {requests.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
            {requests.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(requests.error, "Não foi possível carregar os pedidos.")}
                  onRetry={() => void requests.refetch()}
                />
              </View>
            ) : null}
            {!requests.isLoading && !requests.error && requests.items.length === 0 ? (
              <Body className="mt-4 text-muted">Sem pedidos neste estado.</Body>
            ) : null}
            <View className="mt-4">
              {requests.items.map((request) => (
                <RowLink
                  key={request.id}
                  title={request.title}
                  subtitle={`${request.customer.fullName} · ${request.category.name} · ${request.city}, ${request.neighborhood} · ${request.desiredDate}`}
                  right={
                    <Text className="text-[12px] font-body-semibold text-primary">
                      {request.proposalCount} propostas · {request.status === "open" ? "Em aberto" : "Concluído"}
                    </Text>
                  }
                  onPress={() => router.push({ pathname: "/admin/request" as string, params: { id: request.id } })}
                />
              ))}
            </View>
            {requests.hasMore ? (
              <RowLink
                title={requests.isFetchingNextPage ? "A carregar…" : "Ver mais pedidos"}
                subtitle={`${requests.total} registos`}
                onPress={requests.loadMore}
              />
            ) : null}
          </>
        )}

        <Banner>
          A morada exacta do cliente não é exibida nesta listagem operacional.
        </Banner>

        <RowLink
          title="Verificações"
          subtitle="Processos pendentes de análise"
          onPress={() => router.push(routeFor("A06"))}
        />
      </Page>
    </DesignScreen>
  );
}
