import { ActivityIndicator, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, DesignScreen, Page, RowLink, TabBar, Title } from "../../../shared/components/design";
import { catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientCategorias() {
  const params = useLocalSearchParams<{ q?: string; city?: string; neighborhood?: string; when?: string }>();
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const goToResults = (categoryId?: string) => router.push({
    pathname: String(routeFor("C10")),
    params: { q: params.q ?? "", categoryId: categoryId ?? "", city: params.city ?? "", neighborhood: params.neighborhood ?? "", when: params.when ?? "" },
  });
  return <DesignScreen tabBar={<TabBar active="C07" />}>
    <AppBar title="Categorias" back onBack={() => router.push(routeFor("C08"))} />
    <Page>
      <Title>Escolhe o teu cuidado.</Title>
      {categories.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={categories.error instanceof Error ? categories.error.message : null} />
      <View className="mt-4">
        {categories.data?.map((category) => <RowLink key={category.id} title={category.name} subtitle="Ver profissionais e serviços" onPress={() => goToResults(category.id)} />)}
      </View>
      <RowLink title="Ver todos os resultados" subtitle={params.q || "Todos os serviços"} onPress={() => goToResults()} />
    </Page>
  </DesignScreen>;
}
