import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  Eyebrow,
  Page,
  RowLink,
  Stat,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const lines: [string, string][] = [
  ["Serviços concluídos", "260.000 Kz"],
  ["Comissões · 10%", "−26.000 Kz"],
  ["Rendimento líquido", "234.000 Kz"],
];

export default function BusinessIndicadoresESaldo() {
  return (
    <DesignScreen tabBar={<TabBar active="E11" />}>
      <AppBar title="Indicadores e saldo" />
      <Page>
        <Title>Um negócio saudável.</Title>
        <Eyebrow className="mt-3">Novembro de 2026</Eyebrow>

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          {lines.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[7px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <View className="mt-4 flex-row gap-3">
          <Stat value="72%" label="de ocupação" />
          <Stat value="★ 4,8" label="de satisfação" />
        </View>

        <Body className="mt-3 text-muted">38 serviços concluídos no período</Body>

        <View className="mt-5">
          <RowLink
            title="Repasses à equipa"
            subtitle="Consultar por profissional"
            onPress={() => router.push(routeFor("E04"))}
          />
        </View>
        <RowLink
          title="Conta de recebimento"
          subtitle="IBAN verificado · •••• 5812"
          onPress={() => router.push(routeFor("E03"))}
        />
      </Page>
    </DesignScreen>
  );
}
