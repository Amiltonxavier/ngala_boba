import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Caption,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminAnalisarVerificacao() {
  return (
    <DesignScreen>
      <AppBar title="Analisar verificação" back onBack={() => router.push(routeFor("A06"))} />
      <Page>
        <Title>Carla Domingos</Title>
        <Body className="mt-2 text-muted">Profissional · Processo VF-1082</Body>

        <Banner className="mt-4">Acesso restrito · Documentos pessoais protegidos</Banner>

        <View className="mt-4">
          <RowLink title="Bilhete de Identidade" subtitle="Frente e verso · Documentos recebidos" />
          <RowLink title="Fotografia de rosto" subtitle="Recebida · Conferir correspondência" />
        </View>

        <DesignField
          label="Notas internas"
          value="Documento válido e dados correspondentes."
        />
        <Caption className="mt-3">
          Confirma a correspondência dos dados e a validade dos documentos antes de decidir.
        </Caption>

        <PrimaryButton
          label="Aprovar verificação"
          className="mt-4"
          onPress={() => router.push(routeFor("A13"))}
        />
        <SecondaryButton
          label="Pedir correcção"
          className="mt-3"
          onPress={() => router.push(routeFor("A14"))}
        />
      </Page>
    </DesignScreen>
  );
}
