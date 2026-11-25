import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalPedidosNaTuaZona() {
  return (
    <DesignScreen tabBar={<TabBar active="P10" />}>
      <AppBar title="Pedidos na tua zona" />
      <Page>
        <Title>Novas oportunidades.</Title>

        <View className="mt-4">
          <Segmented items={["Disponíveis", "Minhas propostas"]} active="Disponíveis" />
        </View>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("P11"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças ao domicílio</Text>
            <Text className="mt-2 text-[13px] text-muted">Talatona · 23 nov · Manhã</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">Até 25.000 Kz</Text>
          </Card>
          <Card onPress={() => router.push(routeFor("P11"))}>
            <Text className="text-[17px] font-bold text-ink">Manicure ao domicílio</Text>
            <Text className="mt-2 text-[13px] text-muted">Talatona · 24 nov · Tarde</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">Até 12.000 Kz</Text>
          </Card>
        </View>

        <RowLink
          title="Ver propostas enviadas"
          subtitle="Acompanha respostas e estados"
          onPress={() => router.push(routeFor("P13"))}
        />

        <Banner>
          Vês apenas a zona. A morada exacta fica disponível após contratação.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
