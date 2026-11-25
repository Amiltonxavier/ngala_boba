import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDetalhesAposReagendar() {
  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("C55"))} />
      <Page>
        <Banner>✓ Confirmada · NB-2048</Banner>
        <Title className="mt-4">Tranças box braids</Title>
        <Body className="mt-2 text-muted">Ana Manuel · Estúdio Raiz</Body>

        <RowLink
          title="Terça-feira, 24 de novembro"
          subtitle="14:00–16:30 · Hora de Angola"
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

        <PrimaryButton
          label="Conversar com Ana"
          onPress={() => router.push(routeFor("C57"))}
        />

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          Cancelamento gratuito até 23 nov às 14:00. O valor pago mantém-se, sem custos adicionais.
        </Text>
      </Page>
    </DesignScreen>
  );
}
