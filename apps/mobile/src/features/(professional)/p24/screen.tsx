import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalHistoricoDeServicos() {
  return (
    <DesignScreen tabBar={<TabBar active="P14" />}>
      <AppBar title="Histórico de serviços" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        <Title>Trabalho que fica.</Title>

        <View className="mt-4">
          <Segmented items={["Concluídos", "Cancelados"]} active="Concluídos" />
        </View>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("P17"))}>
            <Text className="text-[17px] font-bold text-ink">Tratamento capilar</Text>
            <Text className="mt-2 text-[13px] text-muted">14 nov · Joana António</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">
              Líquido · 7.200 Kz
            </Text>
          </Card>
          <Card onPress={() => router.push(routeFor("P17"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">9 nov · Marta Silva</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">
              Líquido · 16.200 Kz
            </Text>
          </Card>
        </View>

        <RowLink
          title="Ver rendimentos"
          subtitle="Comissões e valores por período"
          onPress={() => router.push(routeFor("P17"))}
        />
      </Page>
    </DesignScreen>
  );
}
