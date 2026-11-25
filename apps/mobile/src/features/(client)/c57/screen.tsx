import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Avatar,
  Banner,
  Body,
  Card,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  TabBar,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientConversaAposReagendar() {
  return (
    <DesignScreen tabBar={<TabBar active="C47" />}>
      <AppBar title="Conversa com Ana" back onBack={() => router.push(routeFor("C55"))} />
      <Page>
        <View className="flex-row items-center">
          <Avatar name="Ana" />
          <View className="ml-3 flex-1">
            <Body className="font-semibold">Ana Manuel</Body>
            <Text className="text-[12px] text-muted">Profissional verificada</Text>
          </View>
        </View>

        <RowLink
          className="mt-4"
          title="Reserva NB-2048"
          subtitle="Terça, 24 nov · 14:00"
          onPress={() => router.push(routeFor("C56"))}
        />

        <Card className="mt-2">
          <Text className="text-[13px] text-muted">Ana · há 5 min</Text>
          <Text className="mt-2 text-[15px] leading-[21px] text-ink">
            Olá, Joana! O novo horário está confirmado. Espero por ti na terça-feira.
          </Text>
        </Card>
        <Card>
          <Text className="text-[13px] text-muted">Tu · há 3 min</Text>
          <Text className="mt-2 text-[15px] leading-[21px] text-ink">
            Obrigada, Ana! Preciso de levar algum material?
          </Text>
        </Card>

        <Banner>Mantém pagamentos e comunicações na aplicação para tua segurança.</Banner>

        <DesignField className="mt-4" label="Mensagem" placeholder="Escreve uma mensagem…" />
        <PrimaryButton
          label="Enviar mensagem"
          className="mt-3"
          onPress={() => router.push(routeFor("C57"))}
        />
      </Page>
    </DesignScreen>
  );
}
