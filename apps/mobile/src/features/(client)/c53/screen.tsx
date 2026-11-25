import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Card,
  DesignScreen,
  GhostButton,
  Page,
  PrimaryButton,
} from "../../../shared/components/design";
import { FeedbackPanel } from "../../../shared/components/FeedbackPanel";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPedidoDeApoioEnviado() {
  return (
    <DesignScreen>
      <AppBar title="Pedido de apoio enviado" />
      <Page>
        <FeedbackPanel variant="support-request-sent" showActions={false} />

        <Card className="mt-5">
          <Text className="text-[15px] font-semibold text-ink">Pedido de apoio · AP-1082</Text>
          <Text className="mt-2 text-[13px] text-muted">Enviado para joana@email.com</Text>
        </Card>

        <PrimaryButton
          label="Voltar ao início"
          className="mt-2"
          onPress={() => router.push(routeFor("C07"))}
        />
        <GhostButton label="Ajuda e apoio" onPress={() => router.push(routeFor("C42"))} />
      </Page>
    </DesignScreen>
  );
}
