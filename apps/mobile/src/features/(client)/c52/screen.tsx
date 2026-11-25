import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SuccessMark,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservaReagendada() {
  return (
    <DesignScreen>
      <AppBar title="Reserva reagendada" />
      <Page>
        <SuccessMark />
        <Title className="mt-4">Novo horário confirmado.</Title>
        <Body className="mt-3 text-muted">Ana já foi informada da alteração.</Body>

        <Card className="mt-5">
          <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
          <Text className="mt-2 text-[13px] text-muted">Ana Manuel · Estúdio Raiz</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">
            Terça, 24 nov · 14:00 · Pago · 19.000 Kz
          </Text>
        </Card>

        <Banner>
          NB-2048 · A marcação anterior foi substituída. Cancelamento gratuito até 23 nov às 14:00.
        </Banner>

        <PrimaryButton
          label="Voltar às reservas"
          className="mt-4"
          onPress={() => router.push(routeFor("C55"))}
        />
        <RowLink
          title="Ver histórico"
          subtitle="Consultar o estado da reserva anterior"
          onPress={() => router.push(routeFor("C25"))}
        />
      </Page>
    </DesignScreen>
  );
}
