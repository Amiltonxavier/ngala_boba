import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, Banner, DesignScreen, Eyebrow, Page, PrimaryButton, Title, Chip } from "../../../shared/components/design";
import { Input, ErrorMessage, FormStack } from "../../../shared/ui";
import { useRequestDraftStore } from "../requests/store/requestDraftStore";
import { useLocationStore } from "../store/locationStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";
import { routeFor } from "../../../shared/constants/design/routes";
import { useNow } from "../../../shared/hooks/useNow";
import { dateHasPassed } from "../../../shared/utils/availability";
import type { Modality } from "@ngala/contracts";

const modalities: Array<{ value: Modality; label: string }> = [
  { value: "salon", label: "No estabelecimento" },
];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value: string) => isoDate.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export default function ClientPreferenciasDoPedido() {
  const draft = useRequestDraftStore();
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const now = useNow();
  const [error, setError] = useState<string | null>(null);
  useAutomaticLocation();

  // Start from the saved location and update it if the automatic lookup finishes.
  useEffect(() => {
    draft.update({
      ...(draft.city.trim() ? {} : { city: savedCity }),
      ...(draft.neighborhood.trim() ? {} : { neighborhood: savedNeighborhood }),
    });
  }, [savedCity, savedNeighborhood]);
  const canContinue = draft.city.trim().length >= 2 && draft.neighborhood.trim().length >= 2 && isValidDate(draft.desiredDate) && !dateHasPassed(draft.desiredDate, now);

  const continueToReview = () => {
    if (!canContinue) {
      setError("Indica a cidade, a zona e uma data no formato AAAA-MM-DD.");
      return;
    }
    setError(null);
    router.push(routeFor("C21"));
  };

  return <DesignScreen>
    <AppBar title="Preferências do pedido" back onBack={() => router.push(routeFor("C19"))} />
    <Page>
      <Eyebrow>PEDIDO DE PROPOSTAS · 2 DE 3</Eyebrow>
      <Title className="mt-4">Onde e quando?</Title>
      <View className="mt-6 gap-3">
        <Text className="text-[13px] font-medium text-ink">Tipo de atendimento</Text>
        <View className="flex-row flex-wrap gap-2">
          {modalities.map((item) => <Chip key={item.value} label={item.label} active={draft.modality === item.value} onPress={() => draft.update({ modality: item.value })} />)}
        </View>
      </View>
      <FormStack className="mt-5">
        <Input label="Cidade" value={draft.city} onChangeText={(city) => { draft.update({ city }); setError(null); }} placeholder="Luanda" autoCapitalize="words" error={error && draft.city.trim().length < 2 ? error : null} />
        <Input label="Bairro ou zona" value={draft.neighborhood} onChangeText={(neighborhood) => { draft.update({ neighborhood }); setError(null); }} placeholder="Talatona" autoCapitalize="words" error={error && draft.neighborhood.trim().length < 2 ? error : null} />
        <Input label="Data preferida" value={draft.desiredDate} onChangeText={(desiredDate) => { draft.update({ desiredDate }); setError(null); }} placeholder="AAAA-MM-DD" keyboardType="default" error={error && !isValidDate(draft.desiredDate) ? error : dateHasPassed(draft.desiredDate, now) ? "Esta data já passou. Escolhe hoje ou um dia futuro." : null} />
        <ErrorMessage message={error} />
        <Banner>Os profissionais vêem a zona e a data do pedido. A aplicação não pede a tua morada.</Banner>
        <PrimaryButton label="Rever pedido" onPress={continueToReview} />
      </FormStack>
    </Page>
  </DesignScreen>;
}
