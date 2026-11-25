import { Text } from "react-native";
import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignField,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminReservasDaPlataforma() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Reservas da plataforma" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Cada serviço acompanhado.</Title>

        <DesignField className="mt-4" label="Pesquisar referência" placeholder="NB-2048" />
        <View className="mt-4">
          <Segmented items={["Confirmadas", "Concluídas", "Canceladas"]} active="Confirmadas" />
        </View>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("A06"))}>
            <Text className="text-[13px] font-semibold text-primary">NB-2048 · Tranças</Text>
            <Text className="mt-2 text-[15px] text-ink">Joana → Ana Manuel · 21 nov · 10:00</Text>
            <Text className="mt-2 text-[15px] font-bold text-primary">Pago · 19.000 Kz</Text>
          </Card>
          <Card onPress={() => router.push(routeFor("A06"))}>
            <Text className="text-[13px] font-semibold text-primary">NB-2051 · Ao domicílio</Text>
            <Text className="mt-2 text-[15px] text-ink">Joana → Ana · 23 nov · 23.000 Kz</Text>
          </Card>
        </View>

        <Banner>
          A morada do cliente não é exibida nesta listagem operacional.
        </Banner>

        <RowLink
          title="Verificações"
          subtitle="12 processos pendentes"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Relatórios"
          subtitle="Reservas e comissões por período"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
