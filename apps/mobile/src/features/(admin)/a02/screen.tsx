import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const segments = ["Clientes", "Profissionais", "Espaços"];

export default function AdminUtilizadores() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Utilizadores" />
      <Page>
        <Title>Pessoas da comunidade.</Title>
        <DesignField
          className="mt-4"
          label="Pesquisar utilizador"
          placeholder="Nome ou e-mail"
        />

        <View className="mt-4">
          <Segmented items={segments} active="Clientes" />
        </View>

        <View className="mt-4">
          <RowLink title="Joana António" subtitle="Cliente · Activa · Luanda" />
          <RowLink
            title="Gerir profissionais"
            subtitle="Verificação e estado dos perfis"
            onPress={() => router.push(routeFor("A03"))}
          />
          <RowLink
            title="Categorias e serviços"
            subtitle="Organizar o marketplace"
            onPress={() => router.push(routeFor("A05"))}
          />
          <RowLink
            title="Reservas"
            subtitle="Pesquisar e acompanhar"
            onPress={() => router.push(routeFor("A08"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
