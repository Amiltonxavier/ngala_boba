import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservasAposCancelar() {
  return (
    <DesignScreen tabBar={<TabBar active="C25" />}>
      <AppBar title="Ainda sem reservas" />
      <Page>
        <Title>Sem próximas reservas.</Title>
        <Body className="mt-3 text-muted">
          A reserva NB-2048 foi cancelada. Consulta o reembolso no histórico ou encontra um novo
          cuidado.
        </Body>

        <PrimaryButton
          label="Encontrar um serviço"
          className="mt-5"
          onPress={() => router.push(routeFor("C07"))}
        />
        <SecondaryButton
          label="Ver histórico e reembolso"
          className="mt-3"
          onPress={() => router.push(routeFor("C58"))}
        />

        <RowLink
          className="mt-4"
          title="Reserva NB-2048 · 19.000 Kz"
          subtitle="Cancelada · Reembolso em processamento"
          onPress={() => router.push(routeFor("C60"))}
        />
        <Text className="mt-2 text-[12px] leading-[18px] text-muted">
          O reembolso é enviado para o método original em até 5 dias úteis.
        </Text>
      </Page>
    </DesignScreen>
  );
}
