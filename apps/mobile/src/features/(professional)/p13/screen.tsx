import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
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

export default function ProfessionalAsMinhasPropostas() {
  return (
    <DesignScreen tabBar={<TabBar active="P10" />}>
      <AppBar title="As minhas propostas" back onBack={() => router.push(routeFor("P10"))} />
      <Page>
        <Title>Cada proposta, um estado.</Title>

        <View className="mt-4">
          <Segmented items={["Enviadas", "Contratadas"]} active="Enviadas" />
        </View>

        <Card className="mt-4">
          <Text className="text-[17px] font-bold text-ink">Tranças ao domicílio</Text>
          <Text className="mt-2 text-[13px] text-muted">Joana · 23 nov · Talatona</Text>
          <Text className="mt-2 text-[18px] font-bold text-primary">Enviada · 22.000 Kz</Text>
        </Card>

        <Banner className="mt-1">
          A aguardar resposta da cliente. Avisamos-te quando houver uma decisão.
        </Banner>

        <View className="mt-4">
          <RowLink title="Maquilhagem social" subtitle="Encerrada · Outra proposta seleccionada" />
        </View>

        <SecondaryButton
          label="Ver novos pedidos"
          className="mt-1"
          onPress={() => router.push(routeFor("P10"))}
        />
      </Page>
    </DesignScreen>
  );
}
