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

export default function ProfessionalCriarProposta() {
  return (
    <DesignScreen>
      <AppBar title="Criar proposta" back onBack={() => router.push(routeFor("P11"))} />
      <Page>
        <Title>Uma proposta transparente.</Title>

        <DesignField className="mt-4" label="Serviço e material · Kz" value="22.000" />
        <DesignField className="mt-3" label="Deslocação · Kz" value="2.000" />
        <DesignField className="mt-3" label="Data e horário" value="23 nov · Manhã" />
        <DesignField
          className="mt-3"
          label="Mensagem para a cliente"
          value="Incluo material e finalização."
        />

        <Banner className="mt-4">
          Cliente paga 23.000 Kz: 22.000 Kz + taxa de 1.000 Kz. Comissão profissional: 10% do
          serviço (2.000 Kz). Recebes 20.000 Kz.
        </Banner>

        <PrimaryButton
          label="Enviar proposta"
          className="mt-4"
          onPress={() => router.push(routeFor("P13"))}
        />
      </Page>
    </DesignScreen>
  );
}
