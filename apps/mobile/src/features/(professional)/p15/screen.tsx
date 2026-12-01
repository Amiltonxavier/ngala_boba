import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { LocationMap } from "../../../shared/components/LocationMap";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, paymentsApi, type BookingDetail } from "../../../services";
import { errorMessage } from "../../../shared/utils/errors";
import {
  bookingModalityLabel,
  bookingStatusLabel,
  canChangeBooking,
  paymentMethodLabel,
  paymentStatusLabel,
} from "../../../shared/utils/bookings";
import { formatDateLabel } from "../../../shared/utils/availability";
import { formatKz } from "../../../shared/utils/services";
import { confirmAction } from "../../../shared/utils/confirm";

function moneyRows(booking: BookingDetail): [string, string][] {
  const rows: [string, string][] = [["Valor do serviço", formatKz(booking.quote.servicePriceKz)]];
  if (booking.quote.addonTotalKz > 0) {
    rows.push(["Extras", formatKz(booking.quote.addonTotalKz)]);
  }
  rows.push(["Total acordado", formatKz(booking.quote.totalKz)]);
  return rows;
}

export default function ProfessionalDetalhesDaReserva() {
  const params = useLocalSearchParams<{ id?: string }>();
  const bookingId = params.id;
  const queryClient = useQueryClient();

  const booking = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => bookingsApi.get(bookingId as string),
    enabled: Boolean(bookingId),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
    void queryClient.invalidateQueries({ queryKey: ["bookings"] });
  };

  const confirm = useMutation({ mutationFn: () => bookingsApi.confirm(bookingId as string), onSuccess: refresh });
  const reject = useMutation({
    mutationFn: () => bookingsApi.reject(bookingId as string),
    onSuccess: refresh,
  });
  const complete = useMutation({ mutationFn: () => bookingsApi.complete(bookingId as string), onSuccess: refresh });
  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(bookingId as string),
    onSuccess: refresh,
  });
  const confirmPayment = useMutation({
    mutationFn: (paymentId: string) => paymentsApi.confirm(paymentId),
    onSuccess: refresh,
  });
  const failPayment = useMutation({
    mutationFn: (paymentId: string) => paymentsApi.fail(paymentId),
    onSuccess: refresh,
  });

  const busy =
    confirm.isPending ||
    reject.isPending ||
    complete.isPending ||
    cancel.isPending ||
    confirmPayment.isPending ||
    failPayment.isPending;
  const actionError =
    confirm.error ?? reject.error ?? complete.error ?? cancel.error ?? confirmPayment.error ?? failPayment.error;

  const askReject = async () => {
    if (await confirmAction("Recusar esta reserva? O cliente será notificado.")) reject.mutate();
  };
  const askComplete = async () => {
    if (await confirmAction("Marcar o serviço como concluído? O cliente poderá avaliar.")) {
      complete.mutate();
    }
  };
  const askCancel = async () => {
    if (await confirmAction("Cancelar esta reserva? O cliente será notificado.")) cancel.mutate();
  };
  const askPayment = async (paymentId: string) => {
    if (await confirmAction("Confirmar que o pagamento foi recebido?")) {
      confirmPayment.mutate(paymentId);
    }
  };

  const detail = booking.data;
  const payment = detail?.payment ?? null;

  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        {!bookingId ? (
          <ErrorMessage message="Não foi possível identificar a reserva." />
        ) : null}

        {booking.isLoading ? <ActivityIndicator className="mt-6" /> : null}

        {booking.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(booking.error, "Não foi possível carregar a reserva.")}
              onRetry={() => void booking.refetch()}
            />
          </View>
        ) : null}

        {detail ? (
          <>
            <Banner>
              {bookingStatusLabel(detail.status)} · {detail.reference}
            </Banner>
            <Title className="mt-4">{detail.customerName}</Title>
            <Body className="mt-2 text-muted">
              {detail.serviceName} · {formatDateLabel(detail.date)} · {detail.startTime}–
              {detail.endTime}
            </Body>

            <RowLink
              className="mt-4"
              title={bookingModalityLabel(detail.modality)}
              subtitle={detail.providerName}
              onPress={() => router.push(routeFor("P14"))}
            />

            <View className="rounded-[16px] bg-surface p-4">
              {moneyRows(detail).map(([label, value]) => (
                <View key={label} className="flex-row items-center justify-between py-[6px]">
                  <Text className="text-[14px] text-muted">{label}</Text>
                  <Text className="text-[15px] font-bold text-ink">{value}</Text>
                </View>
              ))}
            </View>

            <LocationMap location={detail.location} />

            <Text className="mt-3 text-[12px] leading-[18px] text-muted">
              A conclusão do serviço fica disponível depois de a reserva estar confirmada.
            </Text>

            <Text className="mt-4 text-[13px] font-semibold text-ink">Pagamento</Text>
            {payment ? (
              <View className="mt-2 rounded-[16px] bg-surface p-4">
                {[
                  ["Método", paymentMethodLabel(payment.method)],
                  ["Estado", paymentStatusLabel(payment.status)],
                  ["Valor", formatKz(payment.amountKz)],
                  ["Referência", payment.reference],
                  [
                    "Confirmado a",
                    payment.paidAt ? formatDateLabel(payment.paidAt.slice(0, 10)) : "—",
                  ],
                ].map(([label, value]) => (
                  <View key={label} className="flex-row items-center justify-between py-[6px]">
                    <Text className="text-[14px] text-muted">{label}</Text>
                    <Text className="text-[15px] font-bold text-ink">{value}</Text>
                  </View>
                ))}

                {payment.status === "pending" ? (
                  <View className="mt-3">
                    <PrimaryButton
                      label={confirmPayment.isPending ? "A confirmar…" : "Confirmar pagamento"}
                      disabled={busy}
                      onPress={() => void askPayment(payment.id)}
                    />
                    <SecondaryButton
                      label={failPayment.isPending ? "A registar…" : "Registar falha"}
                      className="mt-2"
                      disabled={busy}
                      onPress={() => failPayment.mutate(payment.id)}
                    />
                  </View>
                ) : null}
              </View>
            ) : (
              <Banner className="mt-2">Ainda não há pagamento registado para esta reserva.</Banner>
            )}

            <ErrorMessage
              message={actionError ? errorMessage(actionError, "Não foi possível concluir a acção.") : null}
            />

            {detail.status === "pending" ? (
              <View className="mt-4">
                <PrimaryButton
                  label={confirm.isPending ? "A confirmar…" : "Confirmar reserva"}
                  disabled={busy}
                  onPress={() => confirm.mutate()}
                />
                <SecondaryButton
                  label={reject.isPending ? "A recusar…" : "Recusar reserva"}
                  className="mt-2"
                  disabled={busy}
                  onPress={() => void askReject()}
                />
              </View>
            ) : null}

            {detail.status === "confirmed" || detail.status === "in_progress" ? (
              <View className="mt-4">
                <PrimaryButton
                  label={complete.isPending ? "A concluir…" : "Concluir serviço"}
                  disabled={busy}
                  onPress={() => void askComplete()}
                />
                {canChangeBooking(detail.status) ? (
                  <SecondaryButton
                    label={cancel.isPending ? "A cancelar…" : "Cancelar reserva"}
                    className="mt-2"
                    disabled={busy}
                    onPress={() => void askCancel()}
                  />
                ) : null}
              </View>
            ) : null}

            {detail.status === "completed" ? (
              <Banner className="mt-4">
                Serviço concluído. A avaliação do cliente ficou desbloqueada.
              </Banner>
            ) : null}

            {detail.status === "cancelled" || detail.status === "expired" ? (
              <Banner className="mt-4">Esta reserva já não pode ser alterada.</Banner>
            ) : null}
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
