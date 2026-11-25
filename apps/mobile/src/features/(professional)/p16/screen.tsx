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
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalConversaComJoana() {
  return (
    <DesignScreen>
      <AppBar title="Conversa com Joana" back onBack={() => router.push(routeFor("P15"))} />
      <Page>
        <View className="flex-row items-center">
          <Avatar name="Joana" />
          <View className="ml-3 flex-1">
            <Body className="font-semibold">Joana António</Body>
            <Text className="text-[12px] text-muted">Cliente</Text>
          </View>
        </View>

        <RowLink
          className="mt-4"
          title="NB-2048 · Reserva confirmada"
          subtitle="21 nov · 10:00–12:30 · Estúdio Raiz"
          onPress={() => router.push(routeFor("P15"))}
        />

        <Card className="mt-2">
          <Text className="text-[13px] text-muted">Joana · há 12 min</Text>
          <Text className="mt-2 text-[15px] leading-[21px] text-ink">
            Preciso de levar algum material?
          </Text>
        </Card>
        <Card>
          <Text className="text-[13px] text-muted">Tu · há 8 min</Text>
          <Text className="mt-2 text-[15px] leading-[21px] text-ink">
            Olá, Joana! Está tudo incluído. Só precisas de trazer o cabelo lavado e seco.
          </Text>
        </Card>

        <Banner>Mantém pagamentos e comunicações na aplicação para tua segurança.</Banner>

        <DesignField className="mt-4" label="Mensagem" placeholder="Escreve uma mensagem…" />
        <PrimaryButton
          label="Enviar mensagem"
          className="mt-3"
          onPress={() => router.push(routeFor("P16"))}
        />
      </Page>
    </DesignScreen>
  );
}
