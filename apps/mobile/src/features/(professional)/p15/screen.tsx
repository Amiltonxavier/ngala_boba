import { useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Icon } from "../../../shared/components/design";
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
import { externalMapUrl, locationDescription, mapTiles, toCoordinates } from "../../../shared/utils/map";
import { routeFor } from "../../../shared/constants/design/routes";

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
      return { bg: "#FFF3CD", text: "#7A5A00" };
    case "completed":
      return { bg: "#ECE7DE", text: "#4F5B54" };
    case "cancelled":
    case "expired":
      return { bg: "#FBE4E4", text: "#B3261E" };
    default:
      return { bg: "#E6EFE9", text: "#24503F" };
  }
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
  const busy = confirm.isPending || reject.isPending || complete.isPending || cancel.isPending;
  const actionError = confirm.error ?? reject.error ?? complete.error ?? cancel.error;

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
  const [tilesFailed, setTilesFailed] = useState(false);
  const service = detail?.location ? toCoordinates(detail.location.latitude, detail.location.longitude) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8F4" }} edges={["top"]}>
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
              <Icon name="back" tint="#255C4D" />
            </Pressable>
            <Text style={{ flex: 1, textAlign: "center", fontSize: 16, fontWeight: "700", color: "#1B2B24" }}>
              Detalhes da reserva
            </Text>
            <View style={{ width: 44, height: 44 }} />
          </View>

          {!bookingId ? (
            <ErrorMessage message="Não foi possível identificar a reserva." />
          ) : null}

          {booking.isLoading ? <ActivityIndicator style={{ marginTop: 20 }} /> : null}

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
                      <Text style={{ fontSize: 14, fontWeight: "700", color: colors.text }}>
                        {bookingStatusLabel(detail.status)}
                      </Text>
                    </View>
                  );
                })()}
                <Text style={{ fontSize: 13, color: "#4F5B54" }}>
                  Reserva <Text style={{ fontWeight: "700", color: "#1B2B24" }}>{detail.reference}</Text>
                </Text>
              </View>

              {/* Title + customer */}
              <Text style={{ fontSize: 26, fontWeight: "700", color: "#1B2B24", marginTop: 16 }}>{detail.customerName}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#E6EFE9", alignItems: "center", justifyContent: "center" }}>
                  <Icon name="user" size={16} tint="#24503F" />
                </View>
                <Text style={{ fontSize: 15, color: "#4F5B54", marginLeft: 8 }}>
                  {detail.serviceName}
                </Text>
              </View>

              {/* Summary card */}
              <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE7DE", borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 20 }}>
                {[
                  { icon: "calendar" as const, label: "Data", value: formatBookingDate(detail.date) },
                  { icon: "calendar" as const, label: "Horário", value: `${detail.startTime} – ${detail.endTime}` },
                  { icon: "pin" as const, label: "Local", value: bookingModalityLabel(detail.modality) },
                  { icon: "wallet" as const, label: "Valor", value: formatKz(detail.quote.totalKz) },
                ].map((row, index) => (
                  <View key={row.label} style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: index === 0 ? 0 : 1, borderTopColor: "#F0ECE4" }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Icon name={row.icon} size={18} tint="#24503F" />
                      <Text style={{ fontSize: 14, color: "#4F5B54" }}>{row.label}</Text>
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: row.label === "Valor" ? "#24503F" : "#1B2B24" }}>{row.value}</Text>
                  </View>
                ))}
              </View>

              {/* Money breakdown */}
              <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE7DE", borderRadius: 16, paddingVertical: 4, paddingHorizontal: 16, marginTop: 16 }}>
                {moneyRows(detail).map(([label, value], index) => (
                  <View key={label} style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: index === 0 ? 0 : 1, borderTopColor: "#F0ECE4" }}>
                    <Text style={{ fontSize: 14, color: "#4F5B54" }}>{label}</Text>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: "#1B2B24" }}>{value}</Text>
                  </View>
                ))}
              </View>

              {/* Payment */}
              {detail.payment ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: "700", color: "#1B2B24", marginBottom: 12 }}>Pagamento</Text>
                  <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE7DE", borderRadius: 16, padding: 16 }}>
                    <Text style={{ fontSize: 14, color: "#4F5B54" }}>
                      {detail.payment.method} · {detail.payment.status}
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: "700", color: "#24503F", marginTop: 4 }}>
                      {formatKz(detail.payment.amountKz)}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* About service */}
              {detail.description ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: "700", color: "#1B2B24", marginBottom: 12 }}>Sobre o serviço</Text>
                  <Text style={{ fontSize: 15, lineHeight: 23, color: "#4F5B54" }}>{detail.description}</Text>
                </View>
              ) : null}

              {/* Location */}
              {detail.location ? (
                <View style={{ marginTop: 28 }}>
                  <Text style={{ fontSize: 17, fontWeight: "700", color: "#1B2B24", marginBottom: 12 }}>Local do serviço</Text>
                  {service && !tilesFailed ? (
                    <View style={{ height: 140, borderRadius: 16, overflow: "hidden", backgroundColor: "#E6EFE9", position: "relative" }}>
                      {mapTiles(service, 480, 140).map((tile) => (
                        <Image
                          key={tile.key}
                          source={{ uri: tile.url }}
                          style={{ position: "absolute", left: tile.left, top: tile.top, width: 256, height: 256 }}
                          resizeMode="cover"
                          onError={() => setTilesFailed(true)}
                        />
                      ))}
                      <View pointerEvents="none" style={{ position: "absolute", left: 480 / 2 - 9, top: 140 / 2 - 18, alignItems: "center" }}>
                        <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: "#FFFFFF", backgroundColor: "#24503F" }} />
                      </View>
                      <Text style={{ position: "absolute", right: 8, bottom: 8, fontSize: 9, color: "#4F5B54", backgroundColor: "rgba(255,255,255,0.9)", paddingHorizontal: 4, borderRadius: 4 }}>
                        © OpenStreetMap · © CARTO
                      </Text>
                    </View>
                  ) : null}
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: "700", color: "#1B2B24" }}>{detail.location.label ?? detail.providerName}</Text>
                      <Text style={{ fontSize: 13, color: "#4F5B54", marginTop: 2 }}>
                        {locationDescription(detail.location)}
                      </Text>
                    </View>
                    {service ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Abrir no mapa"
                        onPress={() => void Linking.openURL(externalMapUrl(service))}
                        style={{ height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 2, borderColor: "#24503F", alignItems: "center", justifyContent: "center" }}
                      >
                        <Text style={{ fontSize: 14, fontWeight: "600", color: "#24503F" }}>Abrir no mapa</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ) : null}

              <Text style={{ marginTop: 16, fontSize: 12, lineHeight: 18, color: "#4F5B54" }}>
                A conclusão do serviço fica disponível depois de a reserva estar confirmada.
              </Text>

              <ErrorMessage message={actionError ? errorMessage(actionError, "Não foi possível concluir a acção.") : null} />

              {detail.status === "completed" ? (
                <View style={{ marginTop: 16, backgroundColor: "#E6EFE9", borderRadius: 12, padding: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: "#24503F" }}>
                    Serviço concluído. A avaliação do cliente ficou desbloqueada.
                  </Text>
                </View>
              ) : null}

              {detail.status === "cancelled" || detail.status === "expired" ? (
                <View style={{ marginTop: 16, backgroundColor: "#FBE4E4", borderRadius: 12, padding: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: "#B3261E" }}>Esta reserva já não pode ser alterada.</Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>

      {detail && (detail.status === "pending" || detail.status === "confirmed" || detail.status === "in_progress") ? (
        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#FAF8F4", borderTopWidth: 1, borderTopColor: "#ECE7DE", paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
          <View style={{ width: "100%", maxWidth: 480, alignSelf: "center", flexDirection: "row", gap: 12 }}>
            {detail.status === "pending" ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Confirmar reserva"
                  disabled={busy}
                  onPress={() => confirm.mutate()}
                  style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: busy ? "#9DB8AB" : "#24503F", alignItems: "center", justifyContent: "center" }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}>
                    {confirm.isPending ? "A confirmar…" : "Confirmar reserva"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Recusar reserva"
                  disabled={busy}
                  onPress={() => void askReject()}
                  style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: "#B3261E", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", opacity: busy ? 0.6 : 1 }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: "#B3261E" }}>
                    {reject.isPending ? "A recusar…" : "Recusar reserva"}
                  </Text>
                </Pressable>
              </>
            ) : null}

            {detail.status === "confirmed" || detail.status === "in_progress" ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Concluir serviço"
                  disabled={busy}
                  onPress={() => void askComplete()}
                  style={{ flex: 1, height: 52, borderRadius: 14, backgroundColor: busy ? "#9DB8AB" : "#24503F", alignItems: "center", justifyContent: "center" }}
                >
                  <Text style={{ fontSize: 15, fontWeight: "700", color: "#FFFFFF" }}>
                    {complete.isPending ? "A concluir…" : "Concluir serviço"}
                  </Text>
                </Pressable>
                {canChangeBooking(detail.status) ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancelar reserva"
                    disabled={busy}
                    onPress={() => void askCancel()}
                    style={{ flex: 1, height: 52, borderRadius: 14, borderWidth: 2, borderColor: "#B3261E", backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", opacity: busy ? 0.6 : 1 }}
                  >
                    <Text style={{ fontSize: 15, fontWeight: "700", color: "#B3261E" }}>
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