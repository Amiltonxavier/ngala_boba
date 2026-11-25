import { router } from "expo-router";
import { Text } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalPerfilEmAnalise() {
  return (
    <DesignScreen>
      <AppBar title="Perfil em análise" />
      <Page>
        <Title>Recebemos os teus dados.</Title>
        <Body className="mt-3 text-muted">
          Avisamos-te quando a análise terminar. Ainda não podes aceitar reservas.
        </Body>

        <Card className="mt-5" onPress={() => router.push(routeFor("P06"))}>
          <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-primary">
            Próximo passo: os teus serviços
          </Text>
          <Text className="mt-2 text-[15px] text-ink">
            Podes preparar o catálogo enquanto esperas.
          </Text>
        </Card>

        <PrimaryButton
          label="Preparar os meus serviços"
          onPress={() => router.push(routeFor("P06"))}
        />
        <SecondaryButton
          label="Ver estado do perfil"
          className="mt-3"
          onPress={() => router.push(routeFor("P20"))}
        />
      </Page>
    </DesignScreen>
  );
}
