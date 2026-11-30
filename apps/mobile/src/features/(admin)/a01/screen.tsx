import { Text, View } from "react-native";
import { router } from "expo-router";
import { ActivityIndicator } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { SignOutButton } from "../../../shared/components/SignOutButton";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useSessionStore } from "../../../store/sessionStore";
import { errorMessage } from "../../../shared/utils/errors";
import { pendingVerificationsLabel } from "../../../shared/utils/admin";

export default function AdminOperacoes() {
  const token = useSessionStore((state) => state.accessToken);
  const overview = useApiQuery(["admin", "overview"], adminApi.overview, { enabled: Boolean(token) });
  const stats: [string, string][] = overview.data ? [
    ["Utilizadores", overview.data.users.toLocaleString("pt-AO")],
    ["Profissionais", overview.data.providers.toLocaleString("pt-AO")],
    ["Reservas", overview.data.bookings.toLocaleString("pt-AO")],
    ["Pedidos", overview.data.requests.toLocaleString("pt-AO")],
  ] : [];
  return (
    <DesignScreen tabBar={<TabBar active="A01" />}>
      <AppBar title="Operações Ngala boba" />
      <Page>
        <Title>A plataforma, em dia.</Title>
        <Body className="mt-4 text-muted">{new Date().toLocaleDateString("pt-AO", { day: "numeric", month: "short", year: "numeric" })} · Luanda</Body>

        {overview.isLoading ? <ActivityIndicator className="mt-4" /> : null}
        {overview.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(overview.error, "Não foi possível carregar os indicadores.")}
              onRetry={() => void overview.refetch()}
            />
          </View>
        ) : null}
        {!token ? <Body className="mt-4 text-muted">Inicia sessão como administrador para carregar os indicadores.</Body> : null}

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          {stats.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[7px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <View className="mt-4">
          <RowLink
            title="Rever verificações"
            subtitle={
              overview.data
                ? pendingVerificationsLabel(overview.data.pendingVerifications)
                : "Fila de aprovação de profissionais"
            }
            onPress={() => router.push(routeFor("A06"))}
          />
          <RowLink
            title="Gestão da plataforma"
            subtitle="Pessoas e profissionais"
            onPress={() => router.push(routeFor("A02"))}
          />
        </View>

        <SignOutButton className="mt-2" />
      </Page>
    </DesignScreen>
  );
}
