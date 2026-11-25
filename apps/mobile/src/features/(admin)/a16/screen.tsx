import { router } from "expo-router";
import {
  AppBar,
  Body,
  Caption,
  DesignScreen,
  Page,
  PrimaryButton,
  SuccessMark,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminDenunciaResolvida() {
  return (
    <DesignScreen>
      <AppBar title="Denúncia resolvida" />
      <Page>
        <SuccessMark />
        <Title className="mt-4">Decisão registada.</Title>
        <Body className="mt-3 text-muted">
          DN-082 · Advertência enviada e mensagem ocultada.
        </Body>
        <Caption className="mt-4">
          As partes foram notificadas. O registo fica disponível para acompanhamento interno.
        </Caption>

        <PrimaryButton
          label="Voltar à moderação"
          className="mt-6"
          onPress={() => router.push(routeFor("A09"))}
        />
      </Page>
    </DesignScreen>
  );
}
