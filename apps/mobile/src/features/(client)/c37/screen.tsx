import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { bookingsApi } from "../../../services";
import { ErrorMessage, Input } from "../../../shared/ui";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientCancelarReserva() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const cancel = async () => {
    if (!bookingId) { setError("A reserva não foi identificada."); return; }
    setLoading(true); setError(null);
    try {
      await bookingsApi.cancel(bookingId, reason.trim() || undefined);
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível cancelar a reserva."); }
    finally { setLoading(false); }
  };
  const data = booking.data as { serviceName?: string; date?: string; startTime?: string; quote?: { totalKz?: number } } | undefined;
  return <DesignScreen>
    <AppBar title="Cancelar reserva" back onBack={() => router.back()} />
    <Page>
      <Title>Precisas de cancelar?</Title>
      {booking.isLoading ? <Banner className="mt-4">A carregar a reserva…</Banner> : null}
      {data ? <Banner className="mt-4">{data.serviceName} · {data.date} · {data.startTime} · {data.quote?.totalKz?.toLocaleString("pt-AO")} Kz</Banner> : null}
      <Banner className="mt-4">O cancelamento será registado na aplicação. Qualquer acerto do serviço é tratado directamente entre as partes.</Banner>
      <Input className="mt-4" label="Motivo · opcional" value={reason} onChangeText={setReason} placeholder="Indica o motivo" />
      <ErrorMessage message={error} />
      <SecondaryButton label="Manter reserva" className="mt-4" disabled={loading} onPress={() => router.back()} />
      <PrimaryButton label={loading ? "A cancelar…" : "Confirmar cancelamento"} className="mt-3" disabled={loading || !bookingId || booking.isLoading || Boolean(booking.error)} onPress={cancel} />
    </Page>
  </DesignScreen>;
}
