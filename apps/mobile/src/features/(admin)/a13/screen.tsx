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

export default function AdminVerificacaoAprovada() {
  return (
    <DesignScreen>
      <AppBar title="Verificação aprovada" />
      <Page>
        <SuccessMark />
        <Title className="mt-4">Perfil aprovado.</Title>
        <Body className="mt-3 text-muted">Carla Domingos foi notificada.</Body>
        <Caption className="mt-4">
          VF-1082 · Aprovada em 19 nov 2026. A decisão foi registada no histórico.
        </Caption>

        <PrimaryButton
          label="Continuar análises"
          className="mt-6"
          onPress={() => router.push(routeFor("A06"))}
        />
      </Page>
    </DesignScreen>
  );
}
