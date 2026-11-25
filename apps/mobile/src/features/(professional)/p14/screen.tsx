import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  RowLink,
  SecondaryButton,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalAMinhaAgenda() {
  return (
    <DesignScreen tabBar={<TabBar active="P14" />}>
      <AppBar title="A minha agenda" />
      <Page>
        <Title>Tempo bem organizado.</Title>
        <Text className="mt-4 text-[15px] text-muted">21 de novembro de 2026</Text>

        <View className="mt-4">
          <Segmented items={["Sex 20", "Sáb 21", "Dom 22"]} active="Sáb 21" />
        </View>

        <Card className="mt-4" onPress={() => router.push(routeFor("P15"))}>
          <Text className="text-[17px] font-bold text-ink">10:00 · Tranças box braids</Text>
          <Text className="mt-2 text-[13px] text-muted">Joana António · Estúdio Raiz</Text>
          <Text className="mt-2 text-[18px] font-bold text-primary">Confirmada · 2 h 30 min</Text>
        </Card>

        <View className="mt-1">
          <RowLink
            title="14:00–18:00 · Disponível"
            subtitle="Os clientes podem reservar estes horários"
            onPress={() => router.push(routeFor("P09"))}
          />
        </View>

        <SecondaryButton
          label="Gerir disponibilidade"
          className="mt-1"
          onPress={() => router.push(routeFor("P09"))}
        />

        <View className="mt-4">
          <RowLink
            title="Histórico de serviços"
            subtitle="Concluídos e cancelados"
            onPress={() => router.push(routeFor("P24"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
