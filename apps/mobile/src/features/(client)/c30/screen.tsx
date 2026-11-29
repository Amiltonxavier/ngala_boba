import { useState } from "react";
import { Text } from "react-native";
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
import { useSessionStore } from "../../../store/sessionStore";

export default function ClientDefinicoes() {
  const { signOut } = useAuthActions();
  const email = useSessionStore((state) => state.user?.email);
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

        <RowLink
          title="Notificações"
          subtitle="Reservas, propostas e pagamentos"
          onPress={() => router.push(routeFor("C28"))}
        />

        {email ? (
          <Text className="mt-1 text-[13px] leading-[18px] text-muted">Sessão iniciada como {email}.</Text>
        ) : null}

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
