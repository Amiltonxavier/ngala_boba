import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  RowLink,
  SecondaryButton,
  TabBar,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientConversaComAna() {
  return (
    <DesignScreen tabBar={<TabBar active="C47" />}>
      <AppBar title="Conversa com Ana" back onBack={() => router.push(routeFor("C25"))} />
      <Page>
        <Banner>Ana Manuel · Profissional verificada</Banner>

        <View className="mt-4">
          <RowLink
            title="Reserva NB-2048"
            subtitle="21 nov · 10:00 · Confirmada"
            onPress={() => router.push(routeFor("C26"))}
          />
        </View>

        <View className="mt-4 self-start rounded-[16px] bg-surface p-4" style={{ width: "86%" }}>
          <Text className="text-[15px] leading-[21px] text-ink">
            Olá, Joana! A tua marcação está confirmada. Espero por ti no sábado.
          </Text>
          <Text className="mt-2 text-[11px] text-muted">09:32</Text>
        </View>

        <View className="mt-4 rounded-[16px] bg-soft p-4">
          <Text className="text-[15px] leading-[21px] text-primary">
            Obrigada, Ana! Preciso de levar algum material?
          </Text>
          <Text className="mt-2 text-[11px] text-muted">09:34 · Lida</Text>
        </View>

        <Text className="mt-4 text-[12px] text-muted">
          Mantém pagamentos e comunicações na aplicação para tua segurança.
        </Text>

        <DesignField className="mt-4" label="Mensagem" placeholder="Escreve uma mensagem…" />

        <SecondaryButton
          label="Enviar mensagem"
          className="mt-4"
          onPress={() => router.push(routeFor("C24"))}
        />
      </Page>
    </DesignScreen>
  );
}
