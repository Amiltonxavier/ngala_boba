import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, PersonRow, RowLink, TabBar, Title } from "../../../shared/components/design";
import { providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientResultados() {
  const params = useLocalSearchParams<{ q?: string; categoryId?: string }>();
  const providers = useApiQuery(["providers", "search", params.q, params.categoryId], () => providersApi.list({ q: params.q || undefined, categoryId: params.categoryId || undefined }));
  const results = providers.data ?? [];
  return <DesignScreen tabBar={<TabBar active="C07" />}>
    <AppBar title="Resultados" back />
    <Page>
      <Title>{params.q ? `Resultados para ${params.q}` : "Profissionais disponíveis"}</Title>
      <Text className="mt-2 text-[15px] text-muted">{providers.isLoading ? "A procurar…" : `${results.length} profissionais encontrados`}</Text>
      <View className="mt-5"><RowLink title="Filtros e ordenação" subtitle="Refinar os resultados" onPress={() => router.push(routeFor("C33"))} /></View>
      {providers.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={providers.error instanceof Error ? providers.error.message : null} />
      {!providers.isLoading && !providers.error && results.length === 0 ? <Banner>Não encontrámos profissionais para esta pesquisa. Altera os filtros ou tenta outra palavra.</Banner> : null}
      {results.map((provider) => <PersonRow
        key={provider.id}
        name={provider.displayName}
        meta={`${provider.categories.map((entry) => entry.category.name).join(" · ")} · ${provider.neighborhood}, ${provider.city}`}
        rating={provider.rating === null ? "Ainda sem avaliações" : `★ ${provider.rating.toLocaleString("pt-AO")} (${provider.reviewCount})${provider.isVerified ? " · Verificado" : ""}`}
        note={provider.services[0] ? `Desde ${provider.services[0].priceKz.toLocaleString("pt-AO")} Kz` : undefined}
        image={provider.photoUrl}
        onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId: provider.id } })}
      />)}
    </Page>
  </DesignScreen>;
}
