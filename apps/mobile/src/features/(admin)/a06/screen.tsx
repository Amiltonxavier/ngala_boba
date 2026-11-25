import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminVerificacoes() {
  return (
    <DesignScreen tabBar={<TabBar active="A06" />}>
      <AppBar title="Verificações" />
      <Page>
        <Title>Confiança começa aqui.</Title>

        <View className="mt-4">
          <Segmented items={["Pendentes", "Concluídos"]} active="Pendentes" />
        </View>

        <View className="mt-4">
          <RowLink
            title="Carla Domingos"
            subtitle="Profissional · BI e selfie · Há 2 h"
            onPress={() => router.push(routeFor("A07"))}
          />
          <RowLink
            title="Espaço Harmonia"
            subtitle="Estabelecimento · NIF e registo · Há 3 h"
            onPress={() => router.push(routeFor("A07"))}
          />
          <RowLink
            title="Gestão de utilizadores"
            subtitle="Pessoas e perfis da comunidade"
            onPress={() => router.push(routeFor("A02"))}
          />
          <RowLink
            title="Relatórios"
            subtitle="Decisões e tempos de análise"
            onPress={() => router.push(routeFor("A11"))}
          />
        </View>

        <Banner className="mt-1">
          Consulta apenas os dados necessários. Todas as decisões ficam registadas.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
