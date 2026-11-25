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

export default function BusinessPropostaDoEspaco() {
  return (
    <DesignScreen>
      <AppBar title="Proposta do espaço" back onBack={() => router.push(routeFor("E09"))} />
      <Page>
        <Title>Quem vai cuidar?</Title>

        <DesignField className="mt-5" label="Profissional responsável" value="Ana Manuel" />
        <DesignField className="mt-3" label="Serviço e material · Kz" value="21.000" />
        <DesignField className="mt-3" label="Deslocação · Kz" value="2.000" />
        <DesignField className="mt-3" label="Data e horário" value="23 nov · 10:00" />

        <Banner className="mt-4">
          Cliente paga 24.000 Kz, incluindo taxa de 1.000 Kz. Comissão: 2.100 Kz. O espaço
          recebe 20.900 Kz.
        </Banner>

        <PrimaryButton
          label="Enviar proposta"
          className="mt-4"
          onPress={() => router.push(routeFor("E09"))}
        />
      </Page>
    </DesignScreen>
  );
}
