import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cancelBookingSchema, type CancelBookingInput } from "@ngala/contracts";
import { AppBar, Banner, DesignScreen, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { bookingsApi } from "../../../services";
import { ErrorMessage, Input } from "../../../shared/ui";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientCancelarReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CancelBookingInput>({
    resolver: zodResolver(cancelBookingSchema),
    defaultValues: { reason: "" },
  });

  const cancel = async (values: CancelBookingInput) => {
    if (!bookingId) { setSubmitError("A reserva não foi identificada."); return; }
    setLoading(true);
    setSubmitError(null);
    try {
      await bookingsApi.cancel(bookingId, values.reason?.trim() || undefined);
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Não foi possível cancelar a reserva.");
    } finally {
      setLoading(false);
    }
  };

  const data = booking.data;
  return (
    <DesignScreen>
      <AppBar title="Cancelar reserva" back onBack={() => router.back()} />
      <Page>
        <Title>Precisas de cancelar?</Title>
        {booking.isLoading ? <Banner className="mt-4">A carregar a reserva…</Banner> : null}
        {data ? <Banner className="mt-4">{data.serviceName} · {data.date} · {data.startTime} · {data.quote?.totalKz?.toLocaleString("pt-AO")} Kz</Banner> : null}
        <Banner className="mt-4">O cancelamento será registado na aplicação. Qualquer acerto do serviço é tratado directamente entre as partes.</Banner>
        <Controller
          control={control}
          name="reason"
          render={({ field: { value, onChange } }) => (
            <Input className="mt-4" label="Motivo · opcional" value={value ?? ""} onChangeText={onChange} placeholder="Indica o motivo" error={errors.reason?.message} />
          )}
        />
        <ErrorMessage message={submitError} />
        <SecondaryButton label="Manter reserva" className="mt-4" disabled={loading} onPress={() => router.back()} />
        <PrimaryButton label={loading ? "A cancelar…" : "Confirmar cancelamento"} className="mt-3" loading={loading} disabled={loading || !bookingId || booking.isLoading || Boolean(booking.error)} onPress={handleSubmit(cancel)} />
      </Page>
    </DesignScreen>
  );
}
