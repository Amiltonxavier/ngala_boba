import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalAdicionarAoPortfolio() {
  return (
    <DesignScreen>
      <AppBar title="Adicionar ao portefólio" back onBack={() => router.push(routeFor("P08"))} />
      <Page>
        <Title>Mostra o teu melhor.</Title>

        <DesignField
          className="mt-4"
          label="Legenda"
          value="Tranças box braids · Acabamento natural"
        />

        <Banner className="mt-4">
          Ao publicar, confirmas que tens autorização da pessoa fotografada.
        </Banner>

        <PrimaryButton
          label="Publicar fotografia"
          className="mt-4"
          onPress={() => router.push(routeFor("P08"))}
        />
      </Page>
    </DesignScreen>
  );
}
