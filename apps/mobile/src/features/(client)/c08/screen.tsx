import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { manualLocationSchema, type ManualLocationInput } from "@ngala/contracts";
import { AppBar, DesignScreen, Page, RowLink, SectionTitle, Segmented, Title } from "../../../shared/components/design";
import { Button, FormStack, Input } from "../../../shared/ui";
import { Drawer } from "../../../shared/components/Drawer";
import { emptyDiscoveryFilters } from "../../../shared/utils/discovery";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";
import { filtersForLocation } from "../../../shared/utils/discovery";

const POPULAR_SEARCHES = ["Tranças", "Manicure", "Maquilhagem"];

export default function ClientPesquisar() {
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  const setLocation = useLocationStore((state) => state.setLocation);
  const automatic = useAutomaticLocation();
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const savedQuery = useDiscoveryStore((state) => state.filters.q);
  const [search, setSearch] = useState(savedQuery);
  const [locationDrawerOpen, setLocationDrawerOpen] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ManualLocationInput>({
    resolver: zodResolver(manualLocationSchema),
    defaultValues: { city, neighborhood },
  });

  const submit = (value = search) => {
    applyFilters({ ...emptyDiscoveryFilters, q: value.trim(), city, neighborhood });
    router.push(routeFor("C09"));
  };

  const onApplyLocation = async (values: ManualLocationInput) => {
    setLocation(values.city.trim(), values.neighborhood.trim(), "manual");
    applyFilters(
      filtersForLocation(useDiscoveryStore.getState().filters, values.city.trim(), values.neighborhood.trim()),
    );
    setLocationDrawerOpen(false);
  };

  return (
    <DesignScreen>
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
            <Text className="text-[13px] font-body-medium text-ink">Onde</Text>
            <RowLink title={neighborhood || "Escolher zona"} subtitle={city} onPress={() => {
              reset({ city, neighborhood });
              setLocationDrawerOpen(true);
            }} />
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

      <Drawer visible={locationDrawerOpen} title="A tua localização" onClose={() => setLocationDrawerOpen(false)}>
        <FormStack className="mt-2">
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <Input label="Cidade" value={value} onChangeText={onChange} placeholder="Luanda" autoCapitalize="words" error={errors.city?.message} />
            )}
          />
          <Controller
            control={control}
            name="neighborhood"
            render={({ field: { value, onChange } }) => (
              <Input label="Bairro ou zona" value={value} onChangeText={onChange} placeholder="Talatona" autoCapitalize="words" error={errors.neighborhood?.message} />
            )}
          />
          <Button title="Usar esta localização" onPress={handleSubmit(onApplyLocation)} />
          <Button
            title={automatic.status === "loading" ? "A obter localização…" : "Usar a minha localização actual"}
            onPress={() => {
              void automatic.run(true).then(() => setLocationDrawerOpen(false));
            }}
            disabled={automatic.status === "loading"}
          />
        </FormStack>
      </Drawer>
    </DesignScreen>
  );
}
