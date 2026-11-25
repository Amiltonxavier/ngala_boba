import { Text } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientSemLigacao() {
  return (
    <DesignScreen>
      <AppBar title="Sem ligação" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <Icon name="shield" tint="#255C4D" />
        <Title className="mt-5">A ligação fez uma pausa.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Verifica a tua ligação à internet e tenta novamente.
        </Text>

        <Banner className="mt-5">
          Os dados já enviados estão guardados. Não precisas de começar de novo.
        </Banner>

        <PrimaryButton
          className="mt-5"
          label="Tentar novamente"
          onPress={() => router.push(routeFor("C07"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Ir para o início"
          onPress={() => router.push(routeFor("C07"))}
        />
      </Page>
    </DesignScreen>
  );
}
