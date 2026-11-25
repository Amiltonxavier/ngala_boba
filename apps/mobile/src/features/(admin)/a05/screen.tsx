import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const categories = [
  ["Cabelo", "18 serviços activos"],
  ["Unhas", "9 serviços activos"],
  ["Bem-estar", "12 serviços activos"],
];

export default function AdminCategoriasEServicos() {
  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Categorias e serviços" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Um catálogo organizado.</Title>

        <View className="mt-4">
          {categories.map(([name, note]) => (
            <RowLink
              key={name}
              title={name}
              subtitle={note}
              onPress={() => router.push(routeFor("A06"))}
            />
          ))}
        </View>

        <DesignField className="mt-1" label="Nome da categoria" value="Cuidados de pele" />
        <View className="mt-4">
          <Segmented items={["Activa", "Oculta"]} active="Activa" />
        </View>

        <PrimaryButton
          label="Guardar categoria"
          className="mt-4"
          onPress={() => router.push(routeFor("A02"))}
        />
        <RowLink
          title="Ver verificações"
          subtitle="Serviços aguardam aprovação"
          onPress={() => router.push(routeFor("A06"))}
        />
        <RowLink
          title="Relatórios"
          subtitle="Serviços publicados por categoria"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
