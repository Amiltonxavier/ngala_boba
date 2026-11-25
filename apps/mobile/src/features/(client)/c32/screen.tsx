import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientHistorico() {
  return (
    <DesignScreen tabBar={<TabBar active="C25" />}>
      <AppBar title="Histórico" />
      <Page>
        <Title>Os teus cuidados anteriores.</Title>

        <View className="mt-4">
          <Segmented items={["Próximas", "Histórico"]} active="Histórico" />
        </View>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("C31"))}>
            <Text className="text-[17px] font-bold text-ink">Manicure clássica</Text>
            <Text className="mt-2 text-[13px] text-muted">12 nov 2026 · Concluído</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">Pago · 9.000 Kz</Text>
          </Card>
          <PrimaryButton
            label="Avaliar este serviço"
            onPress={() => router.push(routeFor("C31"))}
          />

          <Card className="mt-4" onPress={() => router.push(routeFor("C10"))}>
            <Text className="text-[17px] font-bold text-ink">Massagem relaxante</Text>
            <Text className="mt-2 text-[13px] text-muted">3 nov 2026 · Cancelado pelo profissional</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">
              Reembolsado · 16.000 Kz
            </Text>
          </Card>
          <PrimaryButton
            label="Reservar novamente"
            onPress={() => router.push(routeFor("C10"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
