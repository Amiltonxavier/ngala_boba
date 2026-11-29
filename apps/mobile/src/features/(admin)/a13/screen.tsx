import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Body,
  Caption,
  DesignScreen,
  Page,
  PrimaryButton,
  Banner,
  SuccessMark,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminVerificacaoAprovada() {
  const params = useLocalSearchParams<{ status?: string; name?: string; verificationId?: string }>();
  const status = params.status === "rejected" ? "rejected" : "approved";
  const name = typeof params.name === "string" && params.name ? params.name : "O perfil";
  const verificationId = typeof params.verificationId === "string" ? params.verificationId : "";

  const approved = status === "approved";

  return (
    <DesignScreen>
      <AppBar title={approved ? "Verificação aprovada" : "Correcção pedida"} />
      <Page>
        {approved ? <SuccessMark /> : null}
        {!approved ? (
          <Banner className="mt-4">
            O pedido de correcção foi enviado e registado no histórico.
          </Banner>
        ) : null}
        <Title className="mt-4">
          {approved ? "Perfil aprovado." : "Pedido de correcção enviado."}
        </Title>
        <Body className="mt-3 text-muted">
          {approved
            ? `${name} foi notificado e já pode aparecer nas pesquisas.`
            : `${name} foi notificado para corrigir os documentos.`}
        </Body>
        <Caption className="mt-4">
          {verificationId ? `${verificationId} · ` : ""}
          {approved ? "Aprovada" : "Rejeitada"} em {new Date().toLocaleDateString("pt-AO", { day: "numeric", month: "short", year: "numeric" })}. A decisão foi registada no histórico.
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
