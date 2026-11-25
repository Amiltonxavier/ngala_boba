import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Avatar,
  Banner,
  Body,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalPerfilProfissional() {
  return (
    <DesignScreen tabBar={<TabBar active="P20" />}>
      <AppBar title="Perfil profissional" />
      <Page>
        <View className="flex-row items-center">
          <Avatar name="Ana" size={64} />
          <View className="ml-4 flex-1">
            <Title>Ana Manuel</Title>
            <Body className="mt-1 text-muted">Cabelo natural e tranças · Talatona</Body>
          </View>
        </View>

        <Banner className="mt-4">✓ Identidade verificada · Perfil activo</Banner>

        <RowLink
          className="mt-4"
          title="Editar apresentação"
          subtitle="Dados, especialidades e zona"
          onPress={() => router.push(routeFor("P02"))}
        />
        <RowLink
          title="Serviços e preços"
          subtitle="Gerir o teu catálogo"
          onPress={() => router.push(routeFor("P06"))}
        />
        <RowLink
          title="Portefólio"
          subtitle="Fotografias do teu trabalho"
          onPress={() => router.push(routeFor("P08"))}
        />
        <RowLink
          title="Avaliações"
          subtitle="O que dizem os teus clientes"
          onPress={() => router.push(routeFor("P19"))}
        />
        <RowLink
          title="Dados de recebimento"
          subtitle="Conta bancária e levantamentos"
          onPress={() => router.push(routeFor("P18"))}
        />
        <RowLink
          title="Verificação e documentos"
          subtitle="Documentos protegidos"
          onPress={() => router.push(routeFor("P03"))}
        />
        <Text className="mt-2 text-[12px] leading-[18px] text-muted">
          O teu perfil é mostrado aos clientes tal como o completaste.
        </Text>
      </Page>
    </DesignScreen>
  );
}
