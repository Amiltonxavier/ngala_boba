import { useState } from "react";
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
import { useAuthActions } from "../../auth/hooks/useAuth";

export default function ClientDefinicoes() {
  const { signOut } = useAuthActions();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      router.replace(routeFor("C01"));
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Definições" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>À tua medida.</Title>

        <RowLink title="Notificações de reservas" subtitle="Activadas · E-mail e aplicação" />
        <RowLink title="Novas propostas" subtitle="Activadas · Aplicação" />
        <RowLink title="Idioma" subtitle="Português · Angola" />
        <RowLink title="Termos de utilização" subtitle="Consultar condições" />
        <RowLink title="Eliminar conta" subtitle="Pedir a eliminação dos teus dados" />

        <PrimaryButton
          label={signingOut ? "A terminar sessão…" : "Terminar sessão"}
          className="mt-4"
          disabled={signingOut}
          onPress={handleSignOut}
        />
      </Page>
    </DesignScreen>
  );
}
