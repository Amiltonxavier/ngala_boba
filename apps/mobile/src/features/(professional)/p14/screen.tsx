import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Banner, Card, DesignScreen, Page, RowLink, SecondaryButton, Segmented, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, type BookingSummary } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import {
  agendaDays,
  bookingDurationMinutes,
  bookingStatusLabel,
} from "../../../shared/utils/bookings";
import { durationLabel } from "../../../shared/utils/services";

const DAYS = agendaDays(3);

export default function ProfessionalAMinhaAgenda() {
  const [selected, setSelected] = useState(DAYS[0].date);
  const selectedDay = DAYS.find((day) => day.date === selected) ?? DAYS[0];
  const agenda = usePaginatedQuery<BookingSummary>(
    ["bookings", "agenda", selected],
    ({ limit, cursor }) => bookingsApi.list({ date: selected }, { limit, cursor }),
  );

  return (
    <DesignScreen>
      <AppBar title="A minha agenda" />
      <Page>
        <Title>Tempo bem organizado.</Title>
        <Text className="mt-4 text-[15px] text-muted font-body">{selectedDay.fullLabel}</Text>

        <View className="mt-4">
          <Segmented
            items={DAYS.map((day) => day.label)}
            active={selectedDay.label}
            onChange={(item) => {
              const day = DAYS.find((candidate) => candidate.label === item);
              if (day) setSelected(day.date);
            }}
          />
        </View>

        {agenda.isLoading ? <View className="mt-6"><SkeletonList rows={3} /></View> : null}

        {agenda.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(agenda.error, "Não foi possível carregar a agenda.")}
              onRetry={() => void agenda.refetch()}
            />
          </View>
        ) : null}

        {!agenda.isLoading && !agenda.error && agenda.items.length === 0 ? (
          <View className="mt-4 rounded-2xl bg-tile p-4">
            <Text className="text-[13px] font-body-semibold text-primary">
              Sem reservas neste dia.
            </Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary font-body">
              As reservas confirmadas ou a aguardar confirmação aparecem aqui.
            </Text>
          </View>
        ) : null}

        <View className="mt-4">
          {agenda.items.map((booking) => (
            <Card
              key={booking.id}
              onPress={() =>
                router.push({ pathname: String(routeFor("P15")), params: { id: booking.id } })
              }
            >
              <Text className="text-[16px] font-body-bold text-ink">
                {booking.startTime} · {booking.serviceName}
              </Text>
              <Text className="mt-2 text-[13px] text-muted font-body">
                {booking.customerName ?? "Cliente"} ·{" "}
                {durationLabel(bookingDurationMinutes(booking.startTime, booking.endTime))}
              </Text>
              <Text className="mt-2 text-[15px] font-body-semibold text-primary">
                {bookingStatusLabel(booking.status)}
                {booking.status === "pending" ? " · Confirma o horário" : ""}
              </Text>
            </Card>
          ))}
        </View>

        {agenda.hasMore ? (
          <RowLink
            title={agenda.isFetchingNextPage ? "A carregar…" : "Ver mais reservas"}
            subtitle={`${agenda.total} reservas neste dia`}
            onPress={agenda.loadMore}
          />
        ) : null}

        <RowLink
          className="mt-3"
          title="Histórico de serviços"
          subtitle="Concluídos e cancelados"
          onPress={() => router.push(routeFor("P24"))}
        />

        <SecondaryButton
          label="Gerir disponibilidade"
          className="mt-1"
          onPress={() => router.push(routeFor("P09"))}
        />

        <Banner className="mt-3">
          A agenda mostra as reservas do dia escolhido. Abre uma reserva para confirmar,
          concluir ou consultar o pagamento.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
