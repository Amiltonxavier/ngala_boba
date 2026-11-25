import { router } from "expo-router";
import {
  AppBar,
  Caption,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminPedirCorrecao() {
  return (
    <DesignScreen>
      <AppBar title="Pedir correcção" back onBack={() => router.push(routeFor("A07"))} />
      <Page>
        <Title>Explica o que falta.</Title>
        <Caption className="mt-3">
          A pessoa recebe esta mensagem para corrigir os documentos.
        </Caption>

        <DesignField className="mt-4" label="Motivo" value="Documento pouco legível" />
        <DesignField
          className="mt-3"
          label="Mensagem para o profissional"
          value="Envia uma fotografia nítida do BI, sem reflexos."
        />

        <PrimaryButton
          label="Enviar pedido de correcção"
          className="mt-4"
          onPress={() => router.push(routeFor("A07"))}
        />
      </Page>
    </DesignScreen>
  );
}
