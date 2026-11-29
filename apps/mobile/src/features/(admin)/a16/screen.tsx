import { router, useLocalSearchParams } from "expo-router";
import {
  AppBar,
  Body,
  Caption,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  SuccessMark,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { ticketStatusLabel } from "../../../shared/utils/admin";

export default function AdminDenunciaResolvida() {
  const params = useLocalSearchParams<{ id?: string; status?: string; subject?: string }>();
  const subject = typeof params.subject === "string" && params.subject ? params.subject : "A denúncia";
  const status = typeof params.status === "string" ? params.status : "resolved";

  return (
    <DesignScreen>
      <AppBar title="Denúncia actualizada" />
      <Page>
        <SuccessMark />
        <Title className="mt-4">Decisão registada.</Title>
        <Body className="mt-3 text-muted">
          {subject} · {ticketStatusLabel(status)}.
        </Body>
        <Caption className="mt-4">
          A decisão ficou registada na auditoria e o estado da denúncia é agora “{ticketStatusLabel(status).toLowerCase()}”.
        </Caption>

        <PrimaryButton
          label="Voltar à moderação"
          className="mt-6"
          onPress={() => router.push(routeFor("A09"))}
        />
        <SecondaryButton
          label="Ver relatório operacional"
          className="mt-3"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
