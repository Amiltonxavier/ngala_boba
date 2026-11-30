import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, RowLink, SectionTitle, Segmented, TabBar, Title } from "../../../shared/components/design";
import { Button, FormStack, Input } from "../../../shared/ui";
import { emptyDiscoveryFilters } from "../../../shared/utils/discovery";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";

const POPULAR_SEARCHES = ["Tranças", "Manicure", "Maquilhagem"];

export default function ClientPesquisar() {
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  useAutomaticLocation();
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const savedQuery = useDiscoveryStore((state) => state.filters.q);
  const [search, setSearch] = useState(savedQuery);

  const submit = (value = search) => {
    applyFilters({ ...emptyDiscoveryFilters, q: value.trim(), city, neighborhood });
    router.push(routeFor("C09"));
  };

  return (
    <DesignScreen tabBar={<TabBar active="C07" />}>
      <AppBar title="Pesquisar" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <Title>O que procuras?</Title>
        <FormStack className="mt-6">
          <Input
            label="Serviço ou profissional"
            value={search}
            onChangeText={setSearch}
            placeholder="Ex.: tranças"
            autoCapitalize="sentences"
            returnKeyType="search"
            onSubmitEditing={() => submit()}
          />
          <View className="gap-2">
            <Text className="text-[13px] font-medium text-ink">Onde</Text>
            <RowLink title={neighborhood || "Escolher zona"} subtitle={city} onPress={() => router.push(routeFor("C06"))} />
          </View>
          <Button title="Ver resultados" onPress={() => submit()} />
        </FormStack>
        <SectionTitle className="mt-6">Pesquisas populares</SectionTitle>
        <View className="mt-4">
          <Segmented
            items={POPULAR_SEARCHES}
            active={POPULAR_SEARCHES.includes(search) ? search : ""}
            onChange={(value) => {
              setSearch(value);
              submit(value);
            }}
          />
        </View>
        <View className="mt-4">
          <RowLink
            title="Explorar todas as categorias"
            subtitle="Cabelo, unhas e maquilhagem"
            onPress={() => {
              applyFilters({ ...emptyDiscoveryFilters, q: search.trim(), city, neighborhood });
              router.push(routeFor("C09"));
            }}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
