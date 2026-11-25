import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessGestaoDoEspaco() {
  return (
    <DesignScreen tabBar={<TabBar active="E03" />}>
      <AppBar title="Gestão do espaço" />
      <Page>
        <Title>Estúdio Raiz</Title>
        <Body className="mt-2 text-muted">Configura o espaço e o que a equipa pode fazer.</Body>

        <Banner className="mt-4" tone="lime">
          ✓ Perfil verificado · Talatona
        </Banner>

        <View className="mt-4">
          <RowLink
            title="Dados do estabelecimento"
            subtitle="Nome, morada pública e descrição"
            onPress={() => router.push(routeFor("E01"))}
          />
        </View>
        <RowLink
          title="Catálogo de serviços"
          subtitle="Preços, duração e profissionais"
          onPress={() => router.push(routeFor("E06"))}
        />
        <RowLink
          title="Horários e disponibilidade"
          subtitle="Funcionamento e folgas"
          onPress={() => router.push(routeFor("E12"))}
        />
        <RowLink
          title="Equipa e permissões"
          subtitle="4 profissionais associados"
          onPress={() => router.push(routeFor("E04"))}
        />
        <RowLink
          title="Pedidos e propostas"
          subtitle="Oportunidades para o teu espaço"
          onPress={() => router.push(routeFor("E09"))}
        />
        <RowLink
          title="Rendimentos e indicadores"
          subtitle="Comissões e movimentos"
          onPress={() => router.push(routeFor("E11"))}
        />
      </Page>
    </DesignScreen>
  );
}
