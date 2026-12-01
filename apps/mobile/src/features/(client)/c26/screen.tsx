import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { LocationMap } from "../../../shared/components/LocationMap";
import {
  bookingModalityLabel,
  bookingStatusLabel,
  canChangeBooking,
  canRegisterPayment,
  canReviewBooking,
  paymentMethodLabel,
  paymentStatusLabel,
} from "../../../shared/utils/bookings";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";

export default function ClientDetalhesDaReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  const payment = data?.payment ?? null;
  const review = data?.review ?? null;

  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("C25"))} />
      <Page>
        {booking.isLoading ? <ActivityIndicator className="mt-5" /> : null}
        <ErrorMessage
          message={
            booking.error
              ? errorMessage(booking.error, "Não foi possível carregar a reserva.")
              : !bookingId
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
            <Text className="mt-3 text-[15px] text-muted">
              {data.providerName} · {bookingModalityLabel(data.modality)}
            </Text>
            {data.description ? <Text className="mt-3 text-[14px] leading-[21px] text-muted">{data.description}</Text> : null}

            <LocationMap location={data.location} />

            <View className="mt-5">
              <Card>
                <View className="flex-row justify-between py-1">
                  <Text className="text-[14px] text-muted">Data e hora</Text>
                  <Text className="text-[15px] font-bold text-ink">{data.date} · {data.startTime}–{data.endTime}</Text>
                </View>
                <View className="flex-row justify-between py-1">
                  <Text className="text-[14px] text-muted">Valor do serviço</Text>
                  <Text className="text-[15px] font-bold text-ink">{data.quote.totalKz.toLocaleString("pt-AO")} Kz</Text>
                </View>
              </Card>
            </View>

            <Text className="mt-5 text-[17px] font-bold text-ink">Pagamento</Text>
            {payment ? (
              <View className="mt-3">
                <Card>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-[14px] text-muted">Método</Text>
                    <Text className="text-[15px] font-bold text-ink">{paymentMethodLabel(payment.method)}</Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-[14px] text-muted">Estado</Text>
                    <Text className="text-[15px] font-bold text-ink">{paymentStatusLabel(payment.status)}</Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-[14px] text-muted">Valor registado</Text>
                    <Text className="text-[15px] font-bold text-ink">{payment.amountKz.toLocaleString("pt-AO")} Kz</Text>
                  </View>
                  {payment.paidAt ? (
                    <View className="flex-row justify-between py-1">
                      <Text className="text-[14px] text-muted">Confirmado em</Text>
                      <Text className="text-[15px] font-bold text-ink">{payment.paidAt.slice(0, 10)}</Text>
                    </View>
                  ) : null}
                </Card>
                <Banner className="mt-2">O pagamento é registado na aplicação e confirmado pelo profissional.</Banner>
              </View>
            ) : (
              <>
                <Banner className="mt-2">Ainda não existe pagamento registado para esta reserva.</Banner>
                {canRegisterPayment(data.status, false) ? (
                  <SecondaryButton
                    label="Registar pagamento"
                    className="mt-3"
                    onPress={() =>
                      router.push({ pathname: "/client/payment", params: { bookingId } })
                    }
                  />
                ) : null}
              </>
            )}

            {review ? (
              <View className="mt-5">
                <Text className="text-[17px] font-bold text-ink">A tua avaliação</Text>
                <View className="mt-3">
                  <Card>
                    <Text className="text-[16px] font-semibold text-ink">{"★".repeat(review.rating)}</Text>
                    <Text className="mt-2 text-[14px] leading-[20px] text-muted">{review.comment}</Text>
                  </Card>
                </View>
              </View>
            ) : canReviewBooking(data.status, false) ? (
              <SecondaryButton
                label="Avaliar serviço"
                className="mt-4"
                onPress={() => router.push({ pathname: String(routeFor("C31")), params: { bookingId } })}
              />
            ) : null}

            {canChangeBooking(data.status) ? (
              <>
                <SecondaryButton
                  label="Reagendar"
                  className="mt-4"
                  onPress={() => router.push({ pathname: String(routeFor("C51")), params: { bookingId } })}
                />
                <SecondaryButton
                  label="Cancelar reserva"
                  className="mt-3"
                  onPress={() => router.push({ pathname: String(routeFor("C37")), params: { bookingId } })}
                />
              </>
            ) : null}
          </>
        ) : null}
        <PrimaryButton label="Voltar às reservas" className="mt-5" onPress={() => router.replace(routeFor("C25"))} />
      </Page>
    </DesignScreen>
  );
}
