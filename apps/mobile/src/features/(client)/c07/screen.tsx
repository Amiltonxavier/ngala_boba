import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Chip,
  DesignScreen,
  Icon,
  Page,
  PersonRow,
  RowLink,
  SectionTitle,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { emptyDiscoveryFilters } from "../../../shared/utils/discovery";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi, notificationsApi, providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useSessionStore } from "../../../store/sessionStore";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";
import { LocationNotice } from "../location/LocationNotice";

const HOME_LIMIT = 6;

export default function ClientNgalaBoba() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const token = useSessionStore((state) => state.accessToken);
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount, {
    enabled: Boolean(token),
  });
  const unreadCount = unread.data ?? 0;
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  const automaticLocation = useAutomaticLocation();
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const providers = useApiQuery(
    ["providers", "home", city, neighborhood],
    () => providersApi.list({ city: city || undefined, neighborhood: neighborhood || undefined, limit: HOME_LIMIT }),
    { staleTime: 30_000 },
  );

  const openCategory = (categoryId: string) => {
    applyFilters({ ...emptyDiscoveryFilters, categoryId, city, neighborhood });
    router.push(routeFor("C10"));
  };

  const openAll = () => {
    applyFilters({ ...emptyDiscoveryFilters, city, neighborhood });
    router.push(routeFor("C10"));
  };

  const openEverywhere = () => {
    applyFilters({ ...emptyDiscoveryFilters });
    router.push(routeFor("C10"));
  };

  const items = providers.data?.items ?? [];
  const total = providers.data?.meta.total ?? 0;

  return (
    <DesignScreen tabBar={<TabBar active="C07" />}>
      <AppBar
        title="ngala boba"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Notificações${unreadCount > 0 ? `, ${unreadCount} não lidas` : ""}`}
            onPress={() => router.push(routeFor("C28"))}
            className="h-11 w-11 items-center justify-center"
          >
            <Icon name="bell" tint="#255C4D" />
            {unreadCount > 0 ? (
              <View className="absolute right-0 top-1 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1">
                <Text className="text-[10px] font-bold text-surface">{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
        }
      />
      <Page>
        <Text className="text-[16px] font-bold text-primary">{neighborhood ? `${neighborhood}, ${city}` : city}</Text>
        <Title className="mt-5">Um tempo para ti.</Title>
        <Text className="mt-2 text-[15px] text-muted">Quem vai cuidar de ti hoje?</Text>

        <LocationNotice
          status={automaticLocation.status}
          message={automaticLocation.message}
          onRetry={() => void automaticLocation.retry()}
          onManual={() => router.push({ pathname: String(routeFor("C06")), params: { returnTo: "C07" } })}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(routeFor("C08"))}
          className="mt-5 flex-row items-center rounded-[14px] bg-surface p-4"
        >
          <View className="flex-1">
            <Text className="text-[16px] font-semibold text-ink">Pesquisar um serviço</Text>
            <Text className="mt-1 text-[13px] text-muted">Tranças, unhas, maquilhagem…</Text>
          </View>
          <Text className="text-[24px] text-muted">›</Text>
        </Pressable>

        <View className="mt-5 rounded-[20px] bg-primary p-5">
          <Text className="text-[25px] font-bold leading-[35px] text-surface">
            O teu cuidado,{"\n"}à tua maneira.
          </Text>
          <Text className="mt-2 text-[13px] text-surface">Profissionais verificados. Sem complicações.</Text>
        </View>

        <View className="mt-5">
          {categories.isLoading ? <ActivityIndicator /> : null}
          <ErrorMessage
            message={categories.error ? errorMessage(categories.error, "Não foi possível carregar as categorias.") : null}
            onRetry={() => void categories.refetch()}
          />
          {categories.data?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {categories.data.map((category) => (
                <Chip key={category.id} label={category.name} onPress={() => openCategory(category.id)} />
              ))}
            </ScrollView>
          ) : null}
        </View>

        <SectionTitle className="mt-6">Perto de ti</SectionTitle>
        <View className="mt-4">
          {providers.isLoading ? <ActivityIndicator /> : null}
          <ErrorMessage
            message={providers.error ? errorMessage(providers.error, "Não foi possível carregar os profissionais.") : null}
            onRetry={() => void providers.refetch()}
          />
          {!providers.isLoading && !providers.error && items.length === 0 ? (
            <Banner>
              Ainda não encontrámos profissionais nesta zona. Podes procurar em todas as zonas ou publicar um pedido.
            </Banner>
          ) : null}
          {items.map((provider) => (
            <PersonRow
              key={provider.id}
              name={provider.displayName}
              meta={`${provider.categories.map((entry) => entry.category.name).join(" · ")} · ${provider.neighborhood}, ${provider.city}`}
              rating={
                provider.rating === null
                  ? "Ainda sem avaliações"
                  : `★ ${provider.rating.toLocaleString("pt-AO")} (${provider.reviewCount})${provider.isVerified ? " · Verificado" : ""}`
              }
              note={provider.minPriceKz !== null ? `Desde ${provider.minPriceKz.toLocaleString("pt-AO")} Kz` : undefined}
              image={provider.photoUrl}
              onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId: provider.id } })}
            />
          ))}
        </View>

        {items.length > 0 ? (
          <RowLink
            title="Ver todos os profissionais"
            subtitle={`${total} ${total === 1 ? "profissional disponível" : "profissionais disponíveis"}`}
            onPress={openAll}
          />
        ) : null}
        {!providers.isLoading && !providers.error && items.length === 0 ? (
          <RowLink title="Procurar em todas as zonas" subtitle="Sem filtro de localização" onPress={openEverywhere} />
        ) : null}

        <RowLink
          title="Não encontras o que procuras?"
          subtitle="Publica um pedido e recebe propostas"
          onPress={() => router.push(routeFor("C19"))}
        />
      </Page>
    </DesignScreen>
  );
}
