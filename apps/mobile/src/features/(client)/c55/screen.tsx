import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservasAposReagendar() {
  return (
    <DesignScreen tabBar={<TabBar active="C25" />}>
      <AppBar title="As minhas reservas" />
      <Page>
        <Title>Os teus próximos cuidados.</Title>

        <View className="mt-4">
          <Segmented items={["Próximas", "Histórico"]} active="Próximas" />
        </View>

        <Banner className="mt-4">Confirmada · Terça-feira, 24 nov</Banner>

        <View className="mt-4">
          <Card onPress={() => router.push(routeFor("C56"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">
              Ana Manuel · 24 nov · 14:00 · Estúdio Raiz
            </Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">Pago · 19.000 Kz</Text>
          </Card>
        </View>

        <PrimaryButton
          label="Ver detalhes da reserva"
          onPress={() => router.push(routeFor("C56"))}
        />

        <View className="mt-3">
          <RowLink
            title="Histórico de serviços"
            subtitle="Consultar concluídos e cancelados"
            onPress={() => router.push(routeFor("C32"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
