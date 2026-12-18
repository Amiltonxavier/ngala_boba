import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Chip,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { catalogApi, geographyApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { areaCoordinates } from "../../../shared/utils/discovery";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";

const RADIUS_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: "Sem raio", value: null },
  { label: "5 km", value: 5 },
  { label: "10 km", value: 10 },
  { label: "25 km", value: 25 },
  { label: "50 km", value: 50 },
];

export default function ClientFiltros() {
  const filters = useDiscoveryStore((state) => state.filters);
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const resetFilters = useDiscoveryStore((state) => state.resetFilters);
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const geography = useApiQuery(["geography"], () => geographyApi.list());
  const [categoryId, setCategoryId] = useState(filters.categoryId);
  const [city, setCity] = useState(filters.city || savedCity);
  const [neighborhood, setNeighborhood] = useState(filters.neighborhood || savedNeighborhood);
  const [radiusKm, setRadiusKm] = useState<number | null>(filters.radiusKm);
  const [serviceMode, setServiceMode] = useState<"" | "ESTABLISHMENT" | "DOMICILE" | "BOTH">(filters.serviceMode);
  const [locationSeeded, setLocationSeeded] = useState(false);
  useAutomaticLocation();

  useEffect(() => {
    if (locationSeeded || filters.neighborhood || !savedNeighborhood) return;
    setNeighborhood(savedNeighborhood);
    if (!filters.city) setCity(savedCity);
    setLocationSeeded(true);
  }, [filters.city, filters.neighborhood, locationSeeded, savedCity, savedNeighborhood]);

  const coordinates = areaCoordinates(geography.data, city, neighborhood);
  const radiusWithoutArea = radiusKm !== null && !geography.isLoading && coordinates === null;

  const backToResults = () => {
    if (router.canGoBack()) router.back();
    else router.replace(routeFor("C10"));
  };

  const apply = () => {
    const coords = radiusKm !== null ? areaCoordinates(geography.data, city, neighborhood) : null;
    applyFilters({
      q: filters.q,
      categoryId,
      city: city.trim(),
      neighborhood: neighborhood.trim(),
      radiusKm,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      serviceMode,
    });
    backToResults();
  };

  const clear = () => {
    resetFilters();
    backToResults();
  };

  return (
    <DesignScreen>
      <AppBar title="Filtros" back onBack={() => router.back()} />
      <Page>
        <Title>Encontra o teu ideal.</Title>

        <Text className="mt-5 text-[16px] font-body-bold text-ink">Categoria</Text>
        {categories.isLoading ? <Text className="mt-3 text-[13px] text-muted font-body">A carregar categorias…</Text> : null}
        <ErrorMessage
          message={categories.error ? errorMessage(categories.error, "Não foi possível carregar as categorias.") : null}
          onRetry={() => void categories.refetch()}
        />
        <View className="mt-3 flex-row flex-wrap gap-2">
          <Chip label="Todas" active={!categoryId} onPress={() => setCategoryId("")} />
          {categories.data?.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              active={category.id === categoryId}
              onPress={() => setCategoryId(category.id)}
            />
          ))}
        </View>

        <FormStack className="mt-6">
          <Input label="Cidade" value={city} onChangeText={setCity} placeholder="Luanda" autoCapitalize="words" />
          <Input
            label="Bairro ou zona"
            value={neighborhood}
            onChangeText={setNeighborhood}
            placeholder="Talatona"
            autoCapitalize="words"
          />
        </FormStack>

        <Text className="mt-6 text-[16px] font-body-bold text-ink">Modalidade de atendimento</Text>
        <View className="mt-3 flex-row flex-wrap gap-2">
          <Chip label="Todos" active={!serviceMode} onPress={() => setServiceMode("")} />
          <Chip label="No estabelecimento" active={serviceMode === "ESTABLISHMENT"} onPress={() => setServiceMode("ESTABLISHMENT")} />
          <Chip label="Ao domicílio" active={serviceMode === "DOMICILE"} onPress={() => setServiceMode("DOMICILE")} />
          <Chip label="Ambos" active={serviceMode === "BOTH"} onPress={() => setServiceMode("BOTH")} />
        </View>

        <Text className="mt-6 text-[16px] font-body-bold text-ink">Raio de procura</Text>
        <View className="mt-3 flex-row flex-wrap gap-2">
          {RADIUS_OPTIONS.map((option) => (
            <Chip
              key={option.label}
              label={option.label}
              active={option.value === radiusKm}
              onPress={() => setRadiusKm(option.value)}
            />
          ))}
        </View>
        {radiusWithoutArea ? (
          <Text className="mt-2 text-[12px] leading-[16px] text-muted font-body">
            Esta zona ainda não tem coordenadas conhecidas, por isso o raio não será aplicado.
          </Text>
        ) : null}
        {radiusKm !== null && geography.error ? (
          <ErrorMessage
            message={errorMessage(geography.error, "Não foi possível verificar as coordenadas desta zona.")}
            onRetry={() => void geography.refetch()}
          />
        ) : null}

        <Banner className="mt-5">Todos os profissionais apresentados são verificados e atendem no estabelecimento.</Banner>

        <PrimaryButton
          className="mt-5"
          label="Aplicar filtros"
          onPress={apply}
          disabled={radiusKm !== null && geography.isLoading}
        />
        <SecondaryButton className="mt-4" label="Limpar filtros" onPress={clear} />
      </Page>
    </DesignScreen>
  );
}
