import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  DesignScreen,
  Eyebrow,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientNotificacoes() {
  return (
    <DesignScreen tabBar={<TabBar active="C07" />}>
      <AppBar title="Notificações" />
      <Page>
        <Title>Fica a par.</Title>

        <Eyebrow className="mt-5">HOJE</Eyebrow>
        <View className="mt-2">
          <RowLink
            title="Reserva confirmada"
            subtitle="Ana Manuel · 21 nov, às 10:00 · Agora"
            onPress={() => router.push(routeFor("C26"))}
          />
          <RowLink
            title="Tens 3 novas propostas"
            subtitle="Tranças ao domicílio · Há 12 min"
            onPress={() => router.push(routeFor("C23"))}
          />
          <RowLink
            title="Ana enviou uma mensagem"
            subtitle="“Espero por ti no sábado.” · Há 18 min"
            onPress={() => router.push(routeFor("C24"))}
          />
        </View>

        <Eyebrow className="mt-3">ANTERIORES</Eyebrow>
        <View className="mt-2">
          <RowLink
            title="Como correu o teu serviço?"
            subtitle="Partilha a tua experiência"
            onPress={() => router.push(routeFor("C31"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
