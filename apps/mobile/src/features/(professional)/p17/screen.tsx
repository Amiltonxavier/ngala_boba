import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  DesignScreen,
  Eyebrow,
  Page,
  PrimaryButton,
  RowLink,
  Stat,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const lines: [string, string][] = [
  ["Serviços concluídos · 4", "42.000 Kz"],
  ["Comissão · 10%", "−4.200 Kz"],
  ["Rendimento líquido", "37.800 Kz"],
  ["Em processamento", "7.800 Kz"],
];

export default function ProfessionalRendimentos() {
  return (
    <DesignScreen tabBar={<TabBar active="P17" />}>
      <AppBar title="Rendimentos" />
      <Page>
        <Title>O teu trabalho, em números.</Title>
        <Eyebrow className="mt-3">Esta semana · 16–22 nov</Eyebrow>

        <View className="mt-4 flex-row gap-3">
          <Stat value="37.800" label="Kz líquidos esta semana" />
          <Stat value="30.000" label="Kz disponíveis" />
        </View>

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          {lines.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[7px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <PrimaryButton
          label="Pedir levantamento"
          className="mt-4"
          onPress={() => router.push(routeFor("P18"))}
        />
        <RowLink
          title="Movimentos e histórico"
          subtitle="Detalhes por serviço"
          onPress={() => router.push(routeFor("P24"))}
        />
      </Page>
    </DesignScreen>
  );
}
