import { useState } from "react";
import { Text } from "react-native";
import { router } from "expo-router";
import { AppBar, Banner, DesignScreen, Icon, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";

export default function ClientTuaLocalizacao() {
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const setLocation = useLocationStore((state) => state.setLocation);
  const [city, setCity] = useState(savedCity);
  const [neighborhood, setNeighborhood] = useState(savedNeighborhood);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    if (city.trim().length < 2 || neighborhood.trim().length < 2) {
      setError("Indica a cidade e o bairro ou zona.");
      return;
    }
    setLocation(city.trim(), neighborhood.trim());
    setCity("");
    setNeighborhood("");
    router.replace(routeFor("C07"));
  };
  return <DesignScreen>
    <AppBar title="A tua localização" back onBack={() => router.push(routeFor("C05"))} />
    <Page>
      <Icon name="pin" tint="#255C4D" />
      <Title className="mt-4">Quem cuida de ti, perto de ti.</Title>
      <Text className="mt-3 text-[15px] leading-[21px] text-muted">Escolhe a zona onde procuras um serviço.</Text>
      <FormStack className="mt-6">
        <Input label="Cidade" value={city} onChangeText={(value) => { setCity(value); setError(null); }} placeholder="Luanda" autoCapitalize="words" error={error && city.trim().length < 2 ? error : null} />
        <Input label="Bairro ou zona" value={neighborhood} onChangeText={(value) => { setNeighborhood(value); setError(null); }} placeholder="Talatona" autoCapitalize="words" error={error && neighborhood.trim().length < 2 ? error : null} />
        <ErrorMessage message={error} />
        <Button title="Usar esta localização" onPress={submit} />
      </FormStack>
      <SecondaryButton label="Agora não" className="mt-4" onPress={() => router.replace(routeFor("C07"))} />
      <Banner className="mt-4">Não precisamos da tua morada exacta para mostrar os serviços.</Banner>
    </Page>
  </DesignScreen>;
}
