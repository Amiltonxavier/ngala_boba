import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientHistoricoAposCancelar() {
  return (
    <DesignScreen tabBar={<TabBar active="C25" />}>
      <AppBar title="Histórico" />
      <Page>
        <Title>Os teus cuidados anteriores.</Title>

        <View className="mt-4">
          <Segmented items={["Próximas", "Histórico"]} active="Histórico" />
        </View>

        <Card className="mt-4" onPress={() => router.push(routeFor("C60"))}>
          <Text className="text-[17px] font-bold text-ink">Tranças box braids · Cancelada</Text>
          <Text className="mt-2 text-[13px] text-muted">NB-2048 · Reembolso em processamento</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">19.000 Kz</Text>
        </Card>

        <Card onPress={() => router.push(routeFor("C31"))}>
          <Text className="text-[17px] font-bold text-ink">Manicure clássica</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">Pago · 9.000 Kz</Text>
        </Card>
        <PrimaryButton
          label="Avaliar este serviço"
          onPress={() => router.push(routeFor("C31"))}
        />

        <Card className="mt-4" onPress={() => router.push(routeFor("C10"))}>
          <Text className="text-[17px] font-bold text-ink">Massagem relaxante</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">
            Reembolsado · 16.000 Kz
          </Text>
        </Card>
        <PrimaryButton label="Reservar novamente" onPress={() => router.push(routeFor("C10"))} />

        <Banner className="mt-3">
          Os reembolsos são enviados para o método de pagamento original.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
