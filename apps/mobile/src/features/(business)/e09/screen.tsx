import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessPedidosEPropostas() {
  return (
    <DesignScreen tabBar={<TabBar active="E03" />}>
      <AppBar title="Pedidos e propostas" />
      <Page>
        <Title>Novas oportunidades.</Title>

        <View className="mt-4">
          <Segmented items={["Pedidos", "Enviadas"]} active="Pedidos" />
        </View>

        <Card className="mt-4" onPress={() => router.push(routeFor("E10"))}>
          <Text className="text-[17px] font-bold text-ink">Tranças ao domicílio</Text>
          <Text className="mt-2 text-[13px] text-muted">Talatona · 23 nov · Manhã</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">Até 25.000 Kz</Text>
        </Card>

        <Body className="mt-2 text-muted">
          Responde em nome do estabelecimento e indica quem fará o atendimento.
        </Body>

        <PrimaryButton
          label="Criar proposta"
          className="mt-4"
          onPress={() => router.push(routeFor("E10"))}
        />
      </Page>
    </DesignScreen>
  );
}
