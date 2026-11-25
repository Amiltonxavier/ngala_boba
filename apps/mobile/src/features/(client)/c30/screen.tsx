import { router } from "expo-router";
import {
  AppBar,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDefinicoes() {
  return (
    <DesignScreen>
      <AppBar title="Definições" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>À tua medida.</Title>

        <RowLink title="Notificações de reservas" subtitle="Activadas · E-mail e aplicação" />
        <RowLink title="Novas propostas" subtitle="Activadas · Aplicação" />
        <RowLink title="Idioma" subtitle="Português · Angola" />
        <RowLink
          title="Privacidade"
          subtitle="Gerir dados e permissões"
          onPress={() => router.push(routeFor("C42"))}
        />
        <RowLink title="Termos de utilização" subtitle="Consultar condições" />
        <RowLink title="Eliminar conta" subtitle="Pedir a eliminação dos teus dados" />

        <PrimaryButton
          label="Terminar sessão"
          className="mt-4"
          onPress={() => router.push(routeFor("C03"))}
        />
      </Page>
    </DesignScreen>
  );
}
