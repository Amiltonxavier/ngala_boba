import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, PersonRow, RowLink, SecondaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { activeFilterCount, providerFiltersFor } from "../../../shared/utils/discovery";
import { routeFor } from "../../../shared/constants/design/routes";
import { providersApi } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useDiscoveryStore } from "../store/discoveryStore";

export default function ClientResultados() {
  const filters = useDiscoveryStore((state) => state.filters);
  const resetFilters = useDiscoveryStore((state) => state.resetFilters);
  const query = providerFiltersFor(filters);
  const providers = usePaginatedQuery(["providers", "search", query], (page) =>
    providersApi.list({ ...query, ...page }),
  );

  const visibleProviders = filters.serviceMode
    ? providers.items.filter((provider) =>
        provider.services.some(
          (service) => service.serviceMode === filters.serviceMode || service.serviceMode === "BOTH",
        ),
      )
    : providers.items;

  const serviceBadges = (provider: (typeof providers.items)[number]): Array<"establishment" | "domicile"> => {
    const modes = new Set(provider.services.map((service) => service.serviceMode));
    const badges: Array<"establishment" | "domicile"> = [];
    if (modes.has("ESTABLISHMENT") || modes.has("BOTH")) badges.push("establishment");
    if (modes.has("DOMICILE") || modes.has("BOTH")) badges.push("domicile");
    return badges;
  };
  const active = activeFilterCount(filters);
  const where = [filters.neighborhood, filters.city].filter(Boolean).join(", ");
  const areaSummary = [where, filters.radiusKm !== null ? `${filters.radiusKm} km` : null].filter(Boolean).join(" · ");

  return (
    <DesignScreen>
      <AppBar title="Resultados" back />
      <Page>
        <Title>{filters.q ? `Resultados para “${filters.q}”` : "Profissionais disponíveis"}</Title>
        <Text className="mt-2 text-[15px] text-muted font-body">
          {providers.isLoading ? "A procurar…" : `${providers.total} ${providers.total === 1 ? "profissional encontrado" : "profissionais encontrados"}`}
          {areaSummary ? ` · ${areaSummary}` : ""}
        </Text>

        <View className="mt-5">
          <RowLink
            title="Filtros"
            subtitle={active ? `${active} ${active === 1 ? "activo" : "activos"}` : "Categoria, zona e raio"}
            onPress={() => router.push(routeFor("C33"))}
          />
        </View>

        {providers.isLoading ? <View className="mt-4"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={providers.error ? errorMessage(providers.error, "Não foi possível carregar os profissionais.") : null}
          onRetry={() => void providers.refetch()}
        />
        {!providers.isLoading && !providers.error && visibleProviders.length === 0 ? (
          <Banner>
            Não encontrámos profissionais para esta pesquisa. Ajusta os filtros ou tenta outra palavra.
          </Banner>
        ) : null}
        {active > 0 && !providers.isLoading && !providers.error && providers.items.length === 0 ? (
          <SecondaryButton className="mt-4" label="Limpar filtros" onPress={resetFilters} />
        ) : null}
        {visibleProviders.map((provider) => (
          <PersonRow
            key={provider.id}
            name={provider.displayName}
            meta={provider.categories.map((entry) => entry.category.name).join(" · ") + " · " + provider.neighborhood + ", " + provider.city}
            badges={serviceBadges(provider)}
            rating={
              provider.rating === null
                ? "Ainda sem avaliações"
                : `${provider.rating.toLocaleString("pt-AO")} (${provider.reviewCount})${provider.isVerified ? " · Verificado" : ""}`
            }
            note={provider.minPriceKz !== null ? `Desde ${provider.minPriceKz.toLocaleString("pt-AO")} Kz` : undefined}
            image={provider.photoUrl}
            onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId: provider.id } })}
          />
        ))}
        {visibleProviders.length > 0 && providers.hasMore ? (
          <SecondaryButton
            label={providers.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
            className="mt-2"
            loading={providers.isFetchingNextPage}
            onPress={providers.loadMore}
          />
        ) : null}
        {!providers.isLoading && !providers.hasMore && providers.items.length > 0 ? (
          <View className="mt-4">
            <Banner>Mostrámos todos os profissionais disponíveis para esta pesquisa.</Banner>
          </View>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
