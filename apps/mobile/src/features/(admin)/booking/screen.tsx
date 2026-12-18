import { colors } from "../../../theme/tokens";
import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Banner, Body, Caption, Card, DesignScreen, Icon, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { LocationMap } from "../../../shared/components/LocationMap";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, type BookingContact } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import {
  bookingModalityLabel,
  bookingStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
} from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";

const dateLabel = (value: string) =>
  new Date(value).toLocaleString("pt-AO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

const historyLabel = (value: string) =>
  new Date(value).toLocaleString("pt-AO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function ContactBlock({ label, contact }: { label: string; contact: BookingContact }) {
  return (
    <View>
      <Text className="text-[11px] font-body-semibold uppercase tracking-[1.2px] text-muted">{label}</Text>
      <Text className="mt-1 text-[15px] font-body-semibold text-ink">{contact.name}</Text>
      {contact.contactName && contact.contactName !== contact.name ? (
        <Caption className="mt-0.5">{contact.contactName}</Caption>
      ) : null}
      <Text selectable className="mt-1 text-[13px] text-muted font-body">
        {contact.email ?? "E-mail não indicado"}
      </Text>
      <Text selectable className="text-[13px] text-muted font-body">
        {contact.phone ?? "Telefone não indicado"}
      </Text>
    </View>
  );
}

export default function AdminDetalheDaReserva() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const booking = useApiQuery(["admin", "booking", id], () => bookingsApi.get(id), { enabled: Boolean(id) });
  const data = booking.data;

  return (
    <DesignScreen>
      <AppBar title="Detalhe da reserva" back onBack={() => router.push(routeFor("A08"))} />
      <Page>
        {booking.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={
            booking.error
              ? errorMessage(booking.error, "Não foi possível carregar a reserva.")
              : !id
                ? "A reserva não foi identificada."
                : null
          }
          onRetry={() => void booking.refetch()}
        />

        {data ? (
          <>
            <Banner>
              {bookingStatusLabel(data.status)} · {data.reference}
            </Banner>
            <Title className="mt-4">{data.serviceName}</Title>
            <Body className="mt-2 text-muted">
              {data.customerName} → {data.providerName} · {bookingModalityLabel(data.modality)}
            </Body>
            {data.description ? <Caption className="mt-2">{data.description}</Caption> : null}

            {data.contacts ? (
              <>
                <Text className="mt-5 text-[15px] font-body-semibold text-ink">Contactos</Text>
                <Card className="mt-2">
                  <ContactBlock label="Cliente" contact={data.contacts.customer} />
                  {data.contacts.provider ? (
                    <View className="mt-3 border-t border-line pt-3">
                      <ContactBlock label="Profissional" contact={data.contacts.provider} />
                    </View>
                  ) : null}
                </Card>
              </>
            ) : null}

            <Text className="mt-5 text-[15px] font-body-semibold text-ink">Reserva</Text>
            <Card className="mt-2">
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Data e hora</Text>
                <Text className="text-[13px] font-body-semibold text-ink">
                  {data.date} · {data.startTime}–{data.endTime}
                </Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Criada em</Text>
                <Text className="text-[13px] font-body-semibold text-ink">{dateLabel(data.createdAt)}</Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Serviço</Text>
                <Text className="text-[13px] font-body-semibold text-ink">{formatKz(data.quote.servicePriceKz)}</Text>
              </View>
              {data.quote.addonTotalKz > 0 ? (
                <View className="flex-row justify-between py-1">
                  <Text className="text-[13px] text-muted font-body">Extras</Text>
                  <Text className="text-[13px] font-body-semibold text-ink">{formatKz(data.quote.addonTotalKz)}</Text>
                </View>
              ) : null}
              <View className="mt-1 flex-row justify-between border-t border-line pt-2">
                <Text className="text-[13px] font-body-semibold text-ink">Total acordado</Text>
                <Text className="text-[16px] font-body-bold text-primary">{formatKz(data.quote.totalKz)}</Text>
              </View>
            </Card>

            <LocationMap location={data.location} />

            {data.items.length > 0 ? (
              <>
                <Text className="mt-3 text-[15px] font-body-semibold text-ink">Itens</Text>
                <Card className="mt-2">
                  {data.items.map((item) => (
                    <View key={item.id} className="flex-row justify-between py-1">
                      <Text className="flex-1 pr-3 text-[13px] text-ink font-body">
                        {item.name}
                        {item.isAddon ? " (extra)" : ""}
                      </Text>
                      <Text className="text-[13px] font-body-semibold text-ink">{formatKz(item.priceKz)}</Text>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}

            <Text className="mt-3 text-[15px] font-body-semibold text-ink">Pagamento</Text>
            {data.payment ? (
              <Card className="mt-2">
                <View className="flex-row justify-between py-1">
                  <Text className="text-[13px] text-muted font-body">Método</Text>
                  <Text className="text-[13px] font-body-semibold text-ink">{paymentMethodLabel(data.payment.method)}</Text>
                </View>
                <View className="flex-row justify-between py-1">
                  <Text className="text-[13px] text-muted font-body">Estado</Text>
                  <Text className="text-[13px] font-body-semibold text-ink">{paymentStatusLabel(data.payment.status)}</Text>
                </View>
                <View className="flex-row justify-between py-1">
                  <Text className="text-[13px] text-muted font-body">Valor registado</Text>
                  <Text className="text-[13px] font-body-semibold text-ink">{formatKz(data.payment.amountKz)}</Text>
                </View>
                {data.payment.paidAt ? (
                  <View className="flex-row justify-between py-1">
                    <Text className="text-[13px] text-muted font-body">Confirmado em</Text>
                    <Text className="text-[13px] font-body-semibold text-ink">{dateLabel(data.payment.paidAt)}</Text>
                  </View>
                ) : null}
              </Card>
            ) : (
              <Banner className="mt-2">Ainda não existe pagamento registado para esta reserva.</Banner>
            )}

            <Text className="mt-3 text-[15px] font-body-semibold text-ink">Histórico</Text>
            {data.history.length === 0 ? (
              <Body className="mt-2 text-muted">Sem alterações de estado registadas.</Body>
            ) : (
              <Card className="mt-2">
                {data.history.map((entry) => (
                  <View key={entry.id} className="border-b border-line py-2 last:border-b-0">
                    <Text className="text-[13px] font-body-semibold text-ink">
                      {entry.fromStatus ? `${bookingStatusLabel(entry.fromStatus)} → ` : ""}
                      {bookingStatusLabel(entry.toStatus)}
                    </Text>
                    <Text className="mt-1 text-[12px] text-muted font-body">{historyLabel(entry.createdAt)}</Text>
                    {entry.note ? <Caption className="mt-1">{entry.note}</Caption> : null}
                  </View>
                ))}
              </Card>
            )}

            {data.review ? (
              <>
                <Text className="mt-3 text-[15px] font-body-semibold text-ink">Avaliação</Text>
                <Card className="mt-2">
                  <View style={{ flexDirection: "row" }}>{Array.from({ length: data.review.rating }).map((_, i) => <Icon key={i} name="star" size={16} tint={colors.primary} />)}</View>
                  <Caption className="mt-1">{data.review.comment}</Caption>
                </Card>
              </>
            ) : null}

            <PrimaryButton label="Voltar às reservas" className="mt-5" onPress={() => router.push(routeFor("A08"))} />
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
