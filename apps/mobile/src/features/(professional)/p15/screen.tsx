import { colors } from "../../../theme/tokens";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Display, Icon, Timeline } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { bookingsApi, type BookingDetail } from "../../../services";
import { errorMessage } from "../../../shared/utils/errors";
import {
  bookingModalityLabel,
  bookingStatusLabel,
  canChangeBooking,
} from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";
import { confirmAction } from "../../../shared/utils/confirm";
import { LocationMap } from "../../../shared/components/LocationMap";
import { routeFor } from "../../../shared/constants/design/routes";
import { ACTIVE_BOOKING_QUERY_KEY, useActiveServiceBooking } from "../../../shared/hooks/useActiveServiceBooking";
import { formatDurationClock, serviceTimerState, useElapsedSeconds } from "../../../shared/hooks/useServiceTimer";

function moneyRows(booking: BookingDetail): [string, string][] {
  const rows: [string, string][] = [["Valor do serviço", formatKz(booking.quote.servicePriceKz)]];
  if (booking.quote.addonTotalKz > 0) {
    rows.push(["Extras", formatKz(booking.quote.addonTotalKz)]);
  }
  rows.push(["Total acordado", formatKz(booking.quote.totalKz)]);
  return rows;
}

function formatBookingDate(date: string): string {
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  const parsed = new Date(`${year}-${month}-${day}T12:00:00Z`);
  const weekday = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][parsed.getUTCDay()] ?? "";
  const monthAbbr = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(month) - 1] ?? month;
  return `${weekday}, ${Number(day)} ${monthAbbr} ${year}`;
}

function statusColors(status: string): { bg: string; text: string } {
  switch (status) {
    case "pending":
      return { bg: colors.warningSoft, text: colors.warning };
    case "completed":
      return { bg: colors.tileStrong, text: colors.muted };
    case "cancelled":
    case "expired":
      return { bg: colors.errorSoft, text: colors.error };
    default:
      return { bg: colors.tile, text: colors.primaryDark };
  }
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Luanda" });
}

export default function ProfessionalDetalhesDaReserva() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const bookingId = typeof params.id === "string" ? params.id : (params.id?.[0] ?? null);
  const queryClient = useQueryClient();

  const booking = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: () => bookingsApi.get(bookingId as string),
    enabled: Boolean(bookingId),
  });
  const activeBooking = useActiveServiceBooking();
  const busyWithAnotherService = Boolean(
    activeBooking.data && activeBooking.data.id !== bookingId,
  );

  const elapsedSec = useElapsedSeconds(
    booking.data?.status === "in_progress" ? (booking.data.startedAt as string | undefined) : null,
    booking.data?.status === "in_progress" ? (booking.data.serverNow as string | undefined) : null,
  );

  const syncAfterMutation = (next: BookingDetail | (Partial<BookingDetail> & { id: string; status: string })) => {
    if (bookingId) queryClient.setQueryData(["booking", bookingId], (prev: BookingDetail | undefined) => prev ? { ...prev, ...next } : prev);
    // Keep active-service cache in sync without polling/refetch.
    if (next.status === "in_progress") {
      queryClient.setQueryData(ACTIVE_BOOKING_QUERY_KEY, (prev: any) => {
        const base = prev ?? (booking.data ? { ...booking.data } : null);
        return base ? { ...base, ...next } : null;
      });
    } else if (next.id && (queryClient.getQueryData(ACTIVE_BOOKING_QUERY_KEY) as any)?.id === next.id) {
      queryClient.setQueryData(ACTIVE_BOOKING_QUERY_KEY, null);
    }
    void queryClient.invalidateQueries({ queryKey: ["bookings"] });
  };

  const confirm = useMutation({ mutationFn: () => bookingsApi.confirm(bookingId as string), onSuccess: (d) => syncAfterMutation(d as any) });
  const reject = useMutation({
    mutationFn: () => bookingsApi.reject(bookingId as string),
    onSuccess: (d) => syncAfterMutation(d as any),
  });
  const complete = useMutation({ mutationFn: () => bookingsApi.complete(bookingId as string), onSuccess: (d) => syncAfterMutation(d as any) });
  const start = useMutation({ mutationFn: () => bookingsApi.start(bookingId as string), onSuccess: (d) => syncAfterMutation(d as any) });
  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(bookingId as string),
    onSuccess: (d) => syncAfterMutation(d as any),
  });
  const busy = confirm.isPending || reject.isPending || complete.isPending || start.isPending || cancel.isPending;
  const actionError = confirm.error ?? reject.error ?? complete.error ?? start.error ?? cancel.error;

  const askReject = async () => {
    if (await confirmAction("Recusar esta reserva? O cliente será notificado.", { title: "Recusar reserva", confirmLabel: "Recusar", destructive: true })) {
      reject.mutate();
    }
  };
  const askComplete = async () => {
    if (await confirmAction("Marcar o serviço como concluído? O cliente poderá avaliar.", { title: "Concluir serviço", confirmLabel: "Concluir" })) {
      complete.mutate();
    }
  };
  const askCancel = async () => {
    if (await confirmAction("Cancelar esta reserva? O cliente será notificado.", { title: "Cancelar reserva", confirmLabel: "Cancelar", destructive: true })) {
      cancel.mutate();
    }
  };

  const detail = booking.data;

  const startWindow = (() => {
    if (!detail || detail.status !== "confirmed") return null;
    const BOOKING_START_TOLERANCE_MINUTES = 10;
    const now = Date.now();
    const start = new Date(detail.startsAt).getTime();
    const toleranceMs = BOOKING_START_TOLERANCE_MINUTES * 60 * 1000;
    if (now < start) return "early" as const;
    if (now > start + toleranceMs) return "late" as const;
    return "open" as const;
  })();
  const startAvailable = startWindow === "open";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120, alignItems: "center" }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: "100%", maxWidth: 480, paddingHorizontal: 20 }}>
          {/* Top bar */}
          <View style={{ height: 56, flexDirection: "row", alignItems: "center" }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={() => router.push(routeFor("P14"))}
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="back" tint={colors.primary} />
            </Pressable>
            <Text style={{ flex: 1, textAlign: "center", fontSize: 16, color: colors.ink }}>
              Detalhes da reserva
            </Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

          {!bookingId ? (
            <ErrorMessage message="Não foi possível identificar a reserva." />
          ) : null}

          {booking.isLoading ? <View style={{ marginTop: 20 }}><SkeletonList rows={3} /></View> : null}

          <ErrorMessage
            message={
              booking.error
                ? errorMessage(booking.error, "Não foi possível carregar a reserva.")
                : null
            }
            onRetry={() => void booking.refetch()}
          />

          {detail ? (
            <>
              {/* Status row */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                {(() => {
                  const colors = statusColors(detail.status);
                  return (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                      <Icon name="check" size={14} tint={colors.text} />
                      <Text style={{ fontSize: 14, color: colors.text }}>
                        {bookingStatusLabel(detail.status)}
                      </Text>
                    </View>
                  );
                })()}
                <Display className="text-center">{detail.reference}</Display>
              </View>

              {/* Title + customer */}
              <Text style={{ fontSize: 26, color: colors.ink, marginTop: 16 }}>{detail.customerName}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.tile, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="user" size={16} tint={colors.primaryDark} />
                </View>
                <Text style={{ fontSize: 15, color: colors.muted, marginLeft: 8 }}>
                  {detail.serviceName}
                </Text>
              </View>

              {detail.status === "in_progress" && detail.startedAt ? (() => {
                const estimatedMin = detail.estimatedDurationMinutes ?? Math.max(1, Math.round((new Date(detail.endsAt).getTime() - new Date(detail.startsAt).getTime()) / 60000));
                const state = serviceTimerState(Math.floor(elapsedSec / 60), estimatedMin);
                const timerColors = state === "overdue"
                  ? { bg: colors.errorSoft, border: colors.errorSoft, text: colors.error, label: "Tempo ultrapassado" }
                  : state === "attention"
                    ? { bg: colors.warningSoft, border: colors.warningSoft, text: colors.warning, label: "A atingir o tempo estimado" }
                    : { bg: colors.tile, border: colors.primarySoft, text: colors.primaryDark, label: "Dentro do prazo" };
                return (
                                      <View style={{ marginTop: 20, backgroundColor: timerColors.bg, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: timerColors.border }}>
                    <Text style={{ fontSize: 13, color: timerColors.text }}>{timerColors.label}</Text>
                    <Text style={{ marginTop: 8, fontSize: 34, color: timerColors.text, fontVariant: ["tabular-nums"] }}>
                      {formatDurationClock(elapsedSec)}
                    </Text>
                    <Text style={{ marginTop: 8, fontSize: 13, color: colors.muted }}>
                      Início efectivo: {formatClock(detail.startedAt as string)} · Estimado: {estimatedMin} min
                    </Text>
                    <Text style={{ marginTop: 4, fontSize: 13, color: colors.muted }}>
                      {detail.customerName} · {detail.serviceName} · {bookingModalityLabel(detail.modality)}
                    </Text>
                    <Text style={{ marginTop: 4, fontSize: 13, color: colors.muted }}>
                      Horário acordado: {detail.startTime} – {detail.endTime}
                    </Text>
                  </View>
                );
              })() : null}

              {/* Summary card */}
              <View style={{ backgroundColor: colors.surface, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 20 }}>
                {[
                  { icon: "calendar" as const, label: "Data", value: formatBookingDate(detail.date) },
                  { icon: "calendar" as const, label: "Horário", value: `${detail.startTime} – ${detail.endTime}` },
                  { icon: "pin" as const, label: "Local", value: bookingModalityLabel(detail.modality) },
                  { icon: "wallet" as const, label: "Valor", value: formatKz(detail.quote.totalKz) },
                ].map((row, index) => (
                  <View key={row.label} style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.tileStrong }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Icon name={row.icon} size={18} tint={colors.primaryDark} />
                      <Text style={{ fontSize: 14, color: colors.muted }}>{row.label}</Text>
                    </View>
                    <Text style={{ fontSize: 15, color: row.label === "Valor" ? colors.primaryDark : colors.ink }}>{row.value}</Text>
                  </View>
                ))}
              </View>

              {/* Money breakdown */}
              <View style={{ backgroundColor: colors.surface, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 16 }}>
                {moneyRows(detail).map(([label, value], index) => (
                  <View key={label} style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.tileStrong }}>
                    <Text style={{ fontSize: 14, color: colors.muted }}>{label}</Text>
                    <Text style={{ fontSize: 15, color: colors.ink }}>{value}</Text>
                  </View>
                ))}
              </View>

              {/* Payment */}
              {detail.payment ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, color: colors.ink, marginBottom: 12 }}>Pagamento</Text>
                  <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 16 }}>
                    <Text style={{ fontSize: 14, color: colors.muted }}>
                      {detail.payment.method} · {detail.payment.status}
                    </Text>
                    <Text style={{ fontSize: 16, color: colors.primaryDark, marginTop: 4 }}>
                      {formatKz(detail.payment.amountKz)}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* About service */}
              {detail.description ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, color: colors.ink, marginBottom: 12 }}>Sobre o serviço</Text>
                  <Text style={{ fontSize: 15, lineHeight: 23, color: colors.muted }}>{detail.description}</Text>
                </View>
              ) : null}

              {/* Location */}
              {detail.location ? (
                <View style={{ marginTop: 28 }}>
                  <LocationMap location={detail.location} />
                </View>
              ) : null}

              <Text style={{ marginTop: 16, fontSize: 12, lineHeight: 18, color: colors.muted }}>
                A conclusão do serviço fica disponível depois de a reserva estar confirmada.
              </Text>

              {detail.status === "confirmed" && startWindow === "early" ? (
                <Text style={{ marginTop: 8, fontSize: 12, lineHeight: 18, color: colors.muted }}>
                  O início do serviço fica disponível a partir de {detail.startTime} de {formatBookingDate(detail.date)}.
                </Text>
              ) : null}
              {detail.status === "confirmed" && startWindow === "late" ? (
                <Text style={{ marginTop: 8, fontSize: 12, lineHeight: 18, color: colors.error }}>
                  A janela de início para esta reserva já foi ultrapassada. Contacta o suporte para reagendar.
                </Text>
              ) : null}
              {detail.status === "confirmed" && busyWithAnotherService ? (
                <Text style={{ marginTop: 8, fontSize: 12, lineHeight: 18, color: colors.error }}>
                  Já existe um serviço em execução. Conclui-o antes de iniciar outro.
                </Text>
              ) : null}

              <ErrorMessage message={actionError ? errorMessage(actionError, "Não foi possível concluir a acção.") : null} />

              {detail.status === "completed" ? (
                <View style={{ marginTop: 16, backgroundColor: colors.tile, borderRadius: 12, padding: 16 }}>
                  <Text style={{ fontSize: 14, color: colors.primaryDark }}>
                    Serviço concluído. A avaliação do cliente ficou desbloqueada.
                  </Text>
                </View>
              ) : null}

              {detail.status === "cancelled" || detail.status === "expired" ? (
                <View style={{ marginTop: 16, backgroundColor: colors.errorSoft, borderRadius: 12, padding: 16 }}>
                  <Text style={{ fontSize: 14, color: colors.error }}>Esta reserva já não pode ser alterada.</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      {detail && (detail.status === "pending" || detail.status === "confirmed" || detail.status === "in_progress") ? (
        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: colors.surface, borderTopColor: colors.tileStrong, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
          <View style={{ width: "100%", maxWidth: 480, alignSelf: "center", flexDirection: "row", gap: 12 }}>
            {detail.status === "pending" ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Confirmar reserva"
                  disabled={busy}
                  onPress={() => confirm.mutate()}
                  style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: busy ? colors.muted : colors.primaryDark, alignItems: "center", justifyContent: "center" }}
                >
                  <Text style={{ fontSize: 15, color: colors.surface }}>
                    {confirm.isPending ? "A confirmar…" : "Confirmar reserva"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Recusar reserva"
                  disabled={busy}
                  onPress={() => void askReject()}
                  style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: colors.error, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", opacity: busy ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: 15, color: colors.error }}>
                    {reject.isPending ? "A recusar…" : "Recusar reserva"}
                  </Text>
                </Pressable>
              </>
            ) : null}

            {detail.status === "confirmed" || detail.status === "in_progress" ? (
              <>
                {detail.status === "confirmed" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Iniciar serviço"
                    disabled={busy || !startAvailable || busyWithAnotherService}
                    onPress={() => start.mutate()}
                    style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: busy || !startAvailable || busyWithAnotherService ? colors.muted : colors.primaryDark, alignItems: "center", justifyContent: "center", opacity: startAvailable && !busyWithAnotherService ? 1 : 0.6 }}
                  >
                    <Text style={{ fontSize: 15, color: colors.surface }}>
                      {start.isPending ? "A iniciar…" : "Iniciar serviço"}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Concluir serviço"
                  disabled={busy}
                  onPress={() => void askComplete()}
                  style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: busy ? colors.muted : colors.primaryDark, alignItems: "center", justifyContent: "center" }}
                >
                  <Text style={{ fontSize: 15, color: colors.surface }}>
                    {complete.isPending ? "A concluir…" : "Concluir serviço"}
                  </Text>
                </Pressable>
                {canChangeBooking(detail.status) ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar reserva"
                    disabled={busy}
                    onPress={() => void askCancel()}
                    style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: colors.error, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", opacity: busy ? 0.6 : 1 }}
                  >
                    <Text style={{ fontSize: 15, color: colors.error }}>
                      {cancel.isPending ? "A cancelar…" : "Cancelar reserva"}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}