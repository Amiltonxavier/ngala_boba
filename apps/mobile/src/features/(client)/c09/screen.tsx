import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, RowLink, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";

export default function ClientCategorias() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const filters = useDiscoveryStore((state) => state.filters);
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);

  const goToResults = (categoryId = "") => {
    applyFilters({
      ...filters,
      categoryId,
      city: filters.city || savedCity,
      neighborhood: filters.neighborhood || savedNeighborhood,
    });
    router.push(routeFor("C10"));
  };

  const where = filters.neighborhood ? `${filters.neighborhood}, ${filters.city}` : filters.city;

  return (
    <DesignScreen>
      <AppBar title="Categorias" back onBack={() => router.push(routeFor("C08"))} />
      <Page>
        <Title>Escolhe o teu cuidado.</Title>
        <Text className="mt-2 text-[15px] text-muted font-body">
          {filters.q ? `Pesquisa: “${filters.q}”` : "Todas as categorias"}
          {where ? ` · ${where}` : ""}
        </Text>
        {categories.isLoading ? <View className="mt-5"><SkeletonList rows={2} /></View> : null}
        <ErrorMessage
          message={categories.error ? errorMessage(categories.error, "Não foi possível carregar as categorias.") : null}
          onRetry={() => void categories.refetch()}
        />
        <View className="mt-4">
          {categories.data?.map((category) => (
            <RowLink
              key={category.id}
              title={category.name}
              subtitle="Ver profissionais e serviços"
              onPress={() => goToResults(category.id)}
            />
          ))}
        </View>
        <RowLink
          title="Ver todos os resultados"
          subtitle={filters.q || where || "Todas as categorias"}
          onPress={() => goToResults()}
        />
      </Page>
    </DesignScreen>
  );
}
