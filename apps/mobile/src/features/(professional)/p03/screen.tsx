import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalVerificarIdentidade() {
  return (
    <DesignScreen>
      <AppBar title="Verificar identidade" back onBack={() => router.push(routeFor("P02"))} />
      <Page>
        <Title>Mais confiança, para todos.</Title>

        <RowLink
          className="mt-4"
          title="Bilhete de Identidade · Frente"
          subtitle="BI_frente.jpg · Carregado"
        />
        <RowLink title="Bilhete de Identidade · Verso" subtitle="BI_verso.jpg · Carregado" />
        <RowLink title="Fotografia de rosto" subtitle="Selfie.jpg · Carregada" />

        <Banner className="mt-2">
          Usamos estes dados apenas para validar a tua identidade e proteger a comunidade.
        </Banner>

        <PrimaryButton
          label="Enviar para verificação"
          className="mt-4"
          onPress={() => router.push(routeFor("P04"))}
        />
      </Page>
    </DesignScreen>
  );
}
