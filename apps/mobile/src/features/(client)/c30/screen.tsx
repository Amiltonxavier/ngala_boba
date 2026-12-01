import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AppBar,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { SignOutButton } from "../../../shared/components/SignOutButton";
import { routeFor } from "../../../shared/constants/design/routes";
import { authService } from "../../auth/services/authService";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useSessionStore } from "../../../store/sessionStore";
import { confirmAction } from "../../../shared/utils/confirm";
import { errorMessage } from "../../../shared/utils/errors";
import { formatDateLabel } from "../../../shared/utils/availability";
import { useDiscoveryStore } from "../store/discoveryStore";
import { hasSavedLocation, useLocationStore } from "../store/locationStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";

export default function ClientDefinicoes() {
  const queryClient = useQueryClient();
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  const source = useLocationStore((state) => state.source);
  const saved = hasSavedLocation({ city, neighborhood, source });
  const profile = useCurrentUser();
  const consentAt = profile.data?.locationConsentAt ?? null;
  const automatic = useAutomaticLocation({ auto: false });
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const removeLocation = async () => {
    if (!(await confirmAction("Remover a localização guardada? Podes defini-la novamente mais tarde."))) return;
    setRemoving(true);
    setError(null);
    try {
      const updated = await authService.updateProfile({ city: null, neighborhood: null });
      queryClient.setQueryData(["auth", "me"], updated);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          city: null,
          neighborhood: null,
        });
      }
      useLocationStore.getState().reset();
      // Do not silently re-acquire the position in this session; the next point
      // of use asks again and the user can re-authorise there.
      useLocationStore.getState().markAttempted();
      useDiscoveryStore.getState().resetFilters();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível remover a localização."));
    } finally {
      setRemoving(false);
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

        <Card className="mt-2">
          <Text className="text-[15px] font-bold text-ink">Localização</Text>
          <Text className="mt-2 text-[13px] leading-[18px] text-muted">
            {saved
              ? `Procuras em ${neighborhood}, ${city}. A localização não é partilhada com os profissionais.`
              : "Ainda não há uma zona guardada. Podes usar o dispositivo ou defini-la manualmente."}
          </Text>
          {saved && consentAt ? (
            <Text className="mt-1 text-[12px] leading-[16px] text-muted">
              Consentimento registado em {formatDateLabel(consentAt.slice(0, 10))}. Podes revogá-lo em
              qualquer momento.
            </Text>
          ) : null}
          {automatic.message ? (
            <Text className="mt-2 text-[12px] leading-[16px] text-primary">{automatic.message}</Text>
          ) : null}
          {error ? <Text className="mt-2 text-[12px] leading-[16px] text-error">{error}</Text> : null}
          <PrimaryButton
            label={automatic.status === "loading" ? "A obter localização…" : "Usar a minha localização"}
            className="mt-3"
            onPress={() => void automatic.run(true)}
            disabled={automatic.status === "loading" || removing}
          />
          <SecondaryButton
            label="Definir manualmente"
            className="mt-2"
            onPress={() => router.push({ pathname: String(routeFor("C06")), params: { returnTo: "C30" } })}
            disabled={removing}
          />
          {saved ? (
            <SecondaryButton
              label={removing ? "A remover…" : "Remover localização"}
              className="mt-2"
              onPress={() => void removeLocation()}
              disabled={removing}
            />
          ) : null}
        </Card>

        <SignOutButton className="mt-1" />
      </Page>
    </DesignScreen>
  );
}
