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

export default function BusinessConvidarProfissional() {
  return (
    <DesignScreen>
      <AppBar title="Convidar profissional" back onBack={() => router.push(routeFor("E04"))} />
      <Page>
        <Title>Mais talento na equipa.</Title>

        <DesignField
          className="mt-5"
          label="E-mail do profissional"
          placeholder="profissional@email.com"
        />
        <DesignField className="mt-3" label="Função" value="Profissional · Agenda própria" />
        <DesignField className="mt-3" label="Especialidade" value="Cabelo" />

        <Banner className="mt-4">
          O convite não dá acesso aos rendimentos gerais nem aos documentos de outros
          profissionais.
        </Banner>

        <PrimaryButton
          label="Enviar convite"
          className="mt-4"
          onPress={() => router.push(routeFor("E04"))}
        />
      </Page>
    </DesignScreen>
  );
}
