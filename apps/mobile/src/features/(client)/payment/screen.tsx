import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import type { PaymentMethod } from "@ngala/contracts";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { ApiError } from "../../../shared/utils/envelope";
import { errorMessage } from "../../../shared/utils/errors";
import { canRegisterPayment, paymentMethodLabel } from "../../../shared/utils/bookings";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, paymentsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";

const METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Dinheiro" },
  { value: "multicaixa_express", label: "Multicaixa Express" },
];

const methodDescription = (method: PaymentMethod) =>
  method === "cash"
    ? "O acerto é feito directamente com o profissional, no estabelecimento."
    : "Registra o método combinado; a aplicação não gera referência nem contacta o Multicaixa.";

export default function ClientRegistarPagamento() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const queryClient = useQueryClient();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), {
    enabled: Boolean(bookingId),
  });
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = booking.data;
  const payment = data?.payment ?? null;
  const canRegister = data ? canRegisterPayment(data.status, Boolean(payment)) : false;

  const register = async () => {
    if (!data) {
      setError("A reserva não foi identificada.");
      return;
    }
    if (!canRegister) {
      setError(
        payment
          ? "Já existe um pagamento registado para esta reserva."
          : "Esta reserva já não aceita pagamentos.",
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await paymentsApi.create({ bookingId: data.id, method, amountKz: data.quote.totalKz });
      await queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId: data.id } });
    } catch (cause) {
      if (cause instanceof ApiError) {
        if (cause.code === "PAYMENT_ALREADY_EXISTS") {
          setError("Já existe um pagamento registado para esta reserva. Consulta o detalhe da reserva.");
        } else if (cause.code === "PAYMENT_BOOKING_CLOSED") {
          setError("Esta reserva já não aceita pagamentos.");
        } else if (cause.code === "PAYMENT_AMOUNT_MISMATCH") {
          setError("O valor acordado mudou. Recarrega a reserva antes de tentar novamente.");
        } else {
          setError(errorMessage(cause, "Não foi possível registar o pagamento."));
        }
      } else {
        setError(errorMessage(cause, "Não foi possível registar o pagamento."));
      }
      await queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar
        title="Registar pagamento"
        back
        onBack={() =>
          router.push({ pathname: String(routeFor("C26")), params: { bookingId } })
        }
      />
      <Page>
        <Title>Como vais pagar?</Title>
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
            <View className="mt-4">
              <Card>
                <Text className="text-[16px] font-bold text-ink">{data.serviceName}</Text>
                <Text className="mt-1 text-[13px] text-muted">
                  {data.providerName} · {data.date} · {data.startTime}–{data.endTime}
                </Text>
                <View className="mt-3 flex-row justify-between border-t border-line pt-3">
                  <Text className="text-[14px] text-muted">Valor acordado</Text>
                  <Text className="text-[17px] font-bold text-primary">
                    {data.quote.totalKz.toLocaleString("pt-AO")} Kz
                  </Text>
                </View>
              </Card>
            </View>

            <Text className="mt-4 text-[15px] font-semibold text-ink">Método de pagamento</Text>
            <View className="mt-2">
              <Segmented
                items={METHODS.map((item) => item.label)}
                active={paymentMethodLabel(method)}
                onChange={(label) =>
                  setMethod(METHODS.find((item) => item.label === label)?.value ?? "cash")
                }
              />
            </View>
            <Text className="mt-2 text-[13px] leading-[18px] text-muted">
              {methodDescription(method)}
            </Text>

            <Banner className="mt-4" tone="warm">
              Registo operacional. A aplicação não processa o pagamento, não pede PIN e não confirma
              automaticamente a reserva.
            </Banner>

            {payment ? (
              <Banner className="mt-4">
                Já existe um pagamento registado para esta reserva. O estado pode ser consultado no
                detalhe da reserva.
              </Banner>
            ) : !canRegister && data ? (
              <Banner className="mt-4">Esta reserva já não aceita pagamentos.</Banner>
            ) : null}

            <ErrorMessage message={error} />

            {payment ? (
              <SecondaryButton
                label="Ver reserva"
                className="mt-4"
                onPress={() =>
                  router.replace({ pathname: String(routeFor("C26")), params: { bookingId: data.id } })
                }
              />
            ) : (
              <PrimaryButton
                label={saving ? "A registar…" : "Registar pagamento"}
                className="mt-4"
                disabled={saving || !canRegister}
                onPress={register}
              />
            )}
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
