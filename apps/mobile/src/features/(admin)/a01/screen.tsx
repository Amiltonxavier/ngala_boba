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
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useSessionStore } from "../../../store/sessionStore";

export default function AdminOperacoes() {
  const token = useSessionStore((state) => state.accessToken);
  const overview = useApiQuery(["admin", "overview"], adminApi.overview, { enabled: Boolean(token) });
  const stats: [string, string][] = overview.data ? [
    ["Utilizadores", overview.data.users.toLocaleString("pt-AO")],
    ["Profissionais", overview.data.providers.toLocaleString("pt-AO")],
    ["Reservas", overview.data.bookings.toLocaleString("pt-AO")],
    ["Comissões", `${overview.data.commissionKz.toLocaleString("pt-AO")} Kz`],
  ] : [];
  return (
    <DesignScreen tabBar={<TabBar active="A01" />}>
      <AppBar title="Operações Ngala boba" />
      <Page>
        <Title>A plataforma, em dia.</Title>
        <Body className="mt-4 text-muted">{new Date().toLocaleDateString("pt-AO", { day: "numeric", month: "short", year: "numeric" })} · Luanda</Body>

        {overview.isLoading ? <ActivityIndicator className="mt-4" /> : null}
        <ErrorMessage message={overview.error instanceof Error ? overview.error.message : null} />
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
            subtitle="12 perfis aguardam análise"
            onPress={() => router.push(routeFor("A06"))}
          />
          <RowLink
            title="Moderação e denúncias"
            subtitle="3 casos por resolver"
            onPress={() => router.push(routeFor("A09"))}
          />
          <RowLink
            title="Gestão da plataforma"
            subtitle="Pessoas, espaços e serviços"
            onPress={() => router.push(routeFor("A02"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
