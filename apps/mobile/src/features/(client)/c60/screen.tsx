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

export default function ClientDetalhesAposCancelar() {
  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("C58"))} />
      <Page>
        <Banner tone="warm">Cancelada · NB-2048</Banner>
        <Title className="mt-4">Tranças box braids</Title>
        <Body className="mt-2 text-muted">Ana Manuel · Estúdio Raiz</Body>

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
          title="Reembolso em processamento"
          subtitle="19.000 Kz · Consultar comprovativo"
          onPress={() => router.push(routeFor("C39"))}
        />

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          O reembolso integral de 19.000 Kz será enviado para o método original em até 5 dias úteis.
        </Text>

        <PrimaryButton
          label="Ver reservas"
          className="mt-4"
          onPress={() => router.push(routeFor("C59"))}
        />
      </Page>
    </DesignScreen>
  );
}
