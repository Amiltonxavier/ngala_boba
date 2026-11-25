import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDetalhesDaReserva() {
  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("C25"))} />
      <Page>
        <Banner>✓ Confirmada · NB-2048</Banner>
        <Title className="mt-4">Tranças box braids</Title>
        <Body className="mt-4 text-muted">Ana Manuel · Estúdio Raiz</Body>

        <View className="mt-4">
          <RowLink
            title="Sábado, 21 de novembro"
            subtitle="10:00–12:30 · Hora de Angola"
            onPress={() => router.push(routeFor("C15"))}
          />
          <RowLink
            title="Local do atendimento"
            subtitle="Estúdio Raiz · Talatona, Luanda"
            onPress={() => router.push(routeFor("C12"))}
          />
          <RowLink
            title="Pagamento confirmado"
            subtitle="19.000 Kz · Ver comprovativo"
            onPress={() => router.push(routeFor("C39"))}
          />
        </View>

        <PrimaryButton
          label="Conversar com Ana"
          className="mt-1"
          onPress={() => router.push(routeFor("C24"))}
        />
        <SecondaryButton
          label="Reagendar"
          className="mt-4"
          onPress={() => router.push(routeFor("C51"))}
        />
        <SecondaryButton
          label="Cancelar reserva"
          className="mt-4"
          onPress={() => router.push(routeFor("C37"))}
        />

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          Cancelamento gratuito até 20 nov às 10:00. Depois desse prazo, consulta as condições antes
          de confirmar.
        </Text>
      </Page>
    </DesignScreen>
  );
}
