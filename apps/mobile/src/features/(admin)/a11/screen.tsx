import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  DesignScreen,
  Eyebrow,
  Page,
  RowLink,
  Stat,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const bars = [
  ["S", 42],
  ["T", 58],
  ["Q", 36],
  ["Q", 64],
  ["S", 78],
  ["S", 52],
  ["D", 30],
] as const;

export default function AdminRelatorios() {
  return (
    <DesignScreen tabBar={<TabBar active="A11" />}>
      <AppBar title="Relatórios" />
      <Page>
        <Title>Decisões com contexto.</Title>
        <Eyebrow className="mt-3">Últimos 7 dias · Luanda</Eyebrow>

        <View className="mt-4 flex-row gap-3">
          <Stat value="1.284" label="Serviços concluídos" />
          <Stat value="24,1 M" label="Volume (Kz)" />
        </View>

        <View className="mt-3 flex-row gap-3">
          <Stat value="2,4 M" label="Comissões · 10%" />
          <Stat value="640" label="Taxas · 1.000 Kz" />
        </View>

        <Text className="mt-6 text-[15px] font-semibold text-ink">Reservas por dia</Text>
        <View className="mt-3 h-[120px] flex-row items-end gap-3 rounded-[16px] bg-surface p-4">
          {bars.map(([day, value], index) => (
            <View key={`${day}-${index}`} className="flex-1 items-center justify-end">
              <View className="w-full rounded-t-[6px] bg-primary" style={{ height: value }} />
              <Text className="mt-2 text-[11px] text-muted">{day}</Text>
            </View>
          ))}
        </View>

        <RowLink
          title="Gestão da plataforma"
          subtitle="Pessoas, espaços e serviços"
          onPress={() => router.push(routeFor("A02"))}
        />
        <RowLink
          title="Verificações"
          subtitle="Tempos médios de análise"
          onPress={() => router.push(routeFor("A06"))}
        />
      </Page>
    </DesignScreen>
  );
}
