import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  GhostButton,
  Page,
  PersonRow,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientFavoritos() {
  return (
    <DesignScreen tabBar={<TabBar active="C29" />}>
      <AppBar title="Favoritos" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>Guardados para depois.</Title>
        <Body className="mt-3 text-muted">Os profissionais e espaços de que gostaste.</Body>

        <View className="mt-4">
          <Segmented items={["Profissionais", "Espaços"]} active="Profissionais" />
        </View>

        <View className="mt-4">
          <PersonRow
            name="Ana Manuel"
            meta="Cabeleireira · Talatona"
            rating="Desde 8.000 Kz"
            onPress={() => router.push(routeFor("C11"))}
          />
          <RowLink
            title="Estúdio Raiz"
            subtitle="Talatona · ★ 4,8 (86)"
            onPress={() => router.push(routeFor("C12"))}
          />
        </View>

        <GhostButton
          label="Descobrir mais profissionais"
          onPress={() => router.push(routeFor("C10"))}
        />
      </Page>
    </DesignScreen>
  );
}
