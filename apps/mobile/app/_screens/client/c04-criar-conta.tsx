import { Text } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../src/components/design";
import { routeFor } from "../../../src/design/routes";

export default function ClientCriarConta() {
  return (
    <DesignScreen>
      <AppBar title="Criar conta" back onBack={() => router.push(routeFor("C02"))} />
      <Page>
        <Title>Vamos conhecer-nos.</Title>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">Começa pelo essencial.</Text>

        <DesignField className="mt-4" label="Nome completo" value="Joana António" />
        <DesignField className="mt-4" label="E-mail" value="joana@email.com" />
        <DesignField className="mt-4" label="Telemóvel · opcional" value="+244 923 456 789" />

        <Text className="mt-4 text-[13px] leading-[18px] text-muted">
          Ao continuar, aceitas os Termos de utilização e a Política de privacidade.
        </Text>
        <PrimaryButton
          label="Criar conta e receber código"
          className="mt-4"
          onPress={() => router.push(routeFor("C05"))}
        />
      </Page>
    </DesignScreen>
  );
}
