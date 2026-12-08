import { useState } from "react";
import { Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { AppBar, Banner, DesignScreen, Icon, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor, profileLocationRoute } from "../../../shared/constants/design/routes";
import { authService } from "../../auth/services/authService";
import { useSessionStore } from "../../../store/sessionStore";
import { errorMessage } from "../../../shared/utils/errors";
import { filtersForLocation } from "../../../shared/utils/discovery";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";

export default function ClientTuaLocalizacao() {
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const queryClient = useQueryClient();
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const setLocation = useLocationStore((state) => state.setLocation);
  const [city, setCity] = useState(savedCity);
  const [neighborhood, setNeighborhood] = useState(savedNeighborhood);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const returnTo = params.returnTo === "C29" ? profileLocationRoute : routeFor("C07");
  const submit = async () => {
    if (city.trim().length < 2 || neighborhood.trim().length < 2) {
      setError("Indica a cidade e o bairro ou zona.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const saved = await authService.updateProfile({
        city: city.trim(),
        neighborhood: neighborhood.trim(),
        locationSource: "manual",
      });
      queryClient.setQueryData(["auth", "me"], saved);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          city: saved.city,
          neighborhood: saved.neighborhood,
        });
      }
      setLocation(city.trim(), neighborhood.trim(), "manual");
      useDiscoveryStore
        .getState()
        .applyFilters(
          filtersForLocation(
            useDiscoveryStore.getState().filters,
            city.trim(),
            neighborhood.trim(),
          ),
        );
      router.replace(returnTo);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível guardar a tua localização."));
    } finally {
      setLoading(false);
    }
  };
  return <DesignScreen>
    <AppBar
      title="A tua localização"
      back
      onBack={() => (params.returnTo === "C29" ? router.replace(profileLocationRoute) : router.push(routeFor("C05")))}
    />
    <Page>
      <Icon name="pin" tint="#255C4D" />
      <Title className="mt-4">Quem cuida de ti, perto de ti.</Title>
      <Text className="mt-3 text-[15px] leading-[21px] text-muted">Escolhe a zona onde procuras um serviço.</Text>
      <FormStack className="mt-6">
        <Input label="Cidade" value={city} onChangeText={(value) => { setCity(value); setError(null); }} placeholder="Luanda" autoCapitalize="words" error={error && city.trim().length < 2 ? error : null} />
        <Input label="Bairro ou zona" value={neighborhood} onChangeText={(value) => { setNeighborhood(value); setError(null); }} placeholder="Talatona" autoCapitalize="words" error={error && neighborhood.trim().length < 2 ? error : null} />
        <ErrorMessage message={error} />
        <Button title={loading ? "A guardar…" : "Usar esta localização"} onPress={() => void submit()} loading={loading} />
      </FormStack>
      <SecondaryButton label="Agora não" className="mt-4" onPress={() => router.replace(returnTo)} disabled={loading} />
      <Banner className="mt-4">Não precisamos da tua morada exacta para mostrar os serviços.</Banner>
    </Page>
  </DesignScreen>;
}
