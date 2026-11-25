import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  RowLink,
  Stat,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalOMeuNegocio() {
  return (
    <DesignScreen tabBar={<TabBar active="P05" />}>
      <AppBar title="O meu negócio" />
      <Page>
        <Title>Bom dia, Ana.</Title>
        <Body className="mt-2 text-muted">Quinta-feira, 19 de novembro</Body>

        <Banner className="mt-4">✓ Perfil verificado · Visível para clientes</Banner>

        <View className="mt-4 flex-row gap-3">
          <Stat value="3" label="Reservas hoje" />
          <Stat value="38.000" label="Kz esta semana" />
        </View>

        <Text className="mt-6 text-[15px] font-semibold text-ink">Próxima reserva</Text>
        <Card className="mt-3" onPress={() => router.push(routeFor("P15"))}>
          <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
          <Text className="mt-2 text-[13px] text-muted">Joana António · 21 nov · 10:00</Text>
          <Text className="mt-2 text-[13px] font-semibold text-primary">Confirmada</Text>
        </Card>

        <RowLink
          title="Envia uma proposta a novos clientes"
          subtitle="Pedidos disponíveis na tua zona"
          onPress={() => router.push(routeFor("P10"))}
        />
        <RowLink
          title="Gerir os meus serviços"
          subtitle="Preços, duração e disponibilidade"
          onPress={() => router.push(routeFor("P06"))}
        />
        <RowLink
          title="A minha agenda"
          subtitle="Reservas e disponibilidade"
          onPress={() => router.push(routeFor("P14"))}
        />
      </Page>
    </DesignScreen>
  );
}
