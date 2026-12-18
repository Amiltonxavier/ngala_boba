import { colors } from "../../../theme/tokens";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { routeFor } from "../../../shared/constants/design/routes";
import { useActiveServiceBooking } from "../../../shared/hooks/useActiveServiceBooking";
import { formatDurationClock, serviceTimerState, useElapsedSeconds } from "../../../shared/hooks/useServiceTimer";

export function InProgressBookingBanner() {
  const { data: booking } = useActiveServiceBooking();
  const elapsedSec = useElapsedSeconds(booking?.startedAt, booking?.serverNow);

  if (!booking || booking.status !== "in_progress" || !booking.startedAt) return null;

  const estimatedMin =
    booking.estimatedDurationMinutes ??
    Math.max(1, Math.round((new Date(booking.endsAt).getTime() - new Date(booking.startsAt).getTime()) / 60000));
  const state = serviceTimerState(Math.floor(elapsedSec / 60), estimatedMin);
  const color = state === "overdue" ? colors.error : state === "attention" ? colors.warning : colors.primaryDark;
  const bg = state === "overdue" ? colors.errorSoft : state === "attention" ? colors.warningSoft : colors.tile;
  const border = state === "overdue" ? colors.errorSoft : state === "attention" ? colors.warningSoft : colors.primarySoft;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir serviço em curso"
      onPress={() => router.push({ pathname: String(routeFor("P15")), params: { id: booking.id } })}
      style={{ marginHorizontal: 12, marginBottom: 8, backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontSize: 12, color }}>Serviço em curso</Text>
        <Text style={{ marginTop: 2, fontSize: 13, color: colors.muted }} numberOfLines={1}>
          {(booking.customerName ?? "Cliente") + " · " + booking.serviceName}
        </Text>
      </View>
      <Text style={{ fontSize: 18, color, fontVariant: ["tabular-nums"] }}>{formatDurationClock(elapsedSec)}</Text>
    </Pressable>
  );
}
