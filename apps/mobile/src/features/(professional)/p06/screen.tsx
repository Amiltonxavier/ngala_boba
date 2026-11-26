import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalOsMeusServicos() {
  return (
    <DesignScreen tabBar={<TabBar active="P06" />}>
      <AppBar title="Os meus serviços" />
      <Page>
        <Title>O teu catálogo.</Title>
        <Body className="mt-3 text-muted">Define preços e duração sem surpresas.</Body>

        <View className="mt-4">
          <RowLink
            title="Tranças box braids"
            subtitle="18.000 Kz · 2 h 30 min · Activo"
            onPress={() => router.push(routeFor("P07"))}
          />
          <RowLink
            title="Tratamento capilar"
            subtitle="8.000 Kz · 1 h · Activo"
            onPress={() => router.push(routeFor("P07"))}
          />
        </View>

        <PrimaryButton
          label="Adicionar serviço"
          onPress={() => router.push(routeFor("P07"))}
        />
        <RowLink
          className="mt-3"
          title="Gerir portefólio"
          subtitle="Mostra resultados do teu trabalho"
          onPress={() => router.push(routeFor("P08"))}
        />
      </Page>
    </DesignScreen>
  );
}
