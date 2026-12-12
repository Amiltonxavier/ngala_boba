import { Pressable, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router } from "expo-router";
import {
  Avatar,
  Banner,
  Caption,
  CategoryCard,
  DesignScreen,
  Icon,
  Page,
  PersonRow,
  RowLink,
  SectionTitle,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { areaCoordinates, emptyDiscoveryFilters, sortProvidersByDistance } from "../../../shared/utils/discovery";
import { categoryIconName, locationLabel, nearbyMeta } from "../../../shared/utils/home";
import { firstName } from "../../../shared/utils/profile";
import { profileLocationRoute, routeFor } from "../../../shared/constants/design/routes";
import { catalogApi, geographyApi, notificationsApi, providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useSessionStore } from "../../../store/sessionStore";
import { useLocationStore } from "../store/locationStore";
import { useDrawerStore } from "../../../store/drawerStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";
import { LocationNotice } from "../location/LocationNotice";

const HOME_LIMIT = 6;

export default function ClientNgalaBoba() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const token = useSessionStore((state) => state.accessToken);
  const sessionUser = useSessionStore((state) => state.user);
  const profile = useCurrentUser();
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount, {
    enabled: Boolean(token),
  });
  const unreadCount = unread.data ?? 0;
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  const hasLocation = useLocationStore((state) => Boolean(state.source && state.neighborhood.trim()));
  const automaticLocation = useAutomaticLocation();
  const applyFilters = useDiscoveryStore((state) => state.applyFilters);
  const geography = useApiQuery(["geography"], () => geographyApi.list());
  const coordinates = hasLocation ? areaCoordinates(geography.data, city, neighborhood) : null;
  const providers = useApiQuery(
    [
      "providers",
      "home",
      city,
      neighborhood,
      coordinates?.latitude ?? null,
      coordinates?.longitude ?? null,
    ],
    () =>
      providersApi.list({
        city: city || undefined,
        neighborhood: neighborhood || undefined,
        latitude: coordinates?.latitude,
        longitude: coordinates?.longitude,
        limit: HOME_LIMIT,
      }),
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

  const items = sortProvidersByDistance(providers.data?.items ?? []);
  const total = providers.data?.meta.total ?? 0;
  const name = profile.data?.fullName ?? sessionUser?.fullName ?? "";
  const avatarUrl = profile.data?.avatarUrl ?? null;
  // Luanda is the store default; only a consented zone becomes the header location.
  const place = hasLocation ? locationLabel(city, neighborhood) : "";

  return (
    <DesignScreen>
      <View className="flex-row items-center px-6 pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={place ? `Localização: ${place}. Alterar` : "Definir localização"}
          onPress={() => router.push(profileLocationRoute)}
          style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
          className="flex-1 pr-3"
        >
          <View className="flex-row items-center">
            <Icon name="pin" size={16} tint="#255C4D" />
            <Text className="ml-1 text-[11px] font-semibold uppercase tracking-[1.5px] text-primary">
              A sua localização
            </Text>
          </View>
          <Text className="mt-1 text-[17px] font-bold text-ink" numberOfLines={1}>
            {place || "Definir localização"}
          </Text>
        </Pressable>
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name ? `Abrir o perfil de ${firstName(name)}` : "Abrir o meu perfil"}
          onPress={() => router.push(routeFor("C29"))}
          style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1, marginLeft: 4 })}
        >
          <Avatar name={name || "?"} size={40} uri={avatarUrl} />
        </Pressable>
      </View>
      <Page>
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
          <Icon name="search" size={20} tint="#63716C" />
        </Pressable>

        <View className="mt-6">
          <SectionTitle>Categorias</SectionTitle>
          <View className="mt-4 flex-row flex-wrap justify-between">
            {categories.isLoading ? <View><SkeletonList rows={2} /></View> : null}
            {categories.data?.map((category) => (
              <CategoryCard
                key={category.id}
                label={category.name}
                icon={categoryIconName(category.icon)}
                onPress={() => openCategory(category.id)}
              />
            ))}
          </View>
          <ErrorMessage
            message={categories.error ? errorMessage(categories.error, "Não foi possível carregar as categorias.") : null}
            onRetry={() => void categories.refetch()}
          />
          {!categories.isLoading && !categories.error && categories.data?.length === 0 ? (
            <Banner>Ainda não há categorias disponíveis.</Banner>
          ) : null}
        </View>

        <SectionTitle className="mt-3">Próximo</SectionTitle>
        {hasLocation && coordinates === null && !geography.isLoading ? (
          <Caption className="mt-2">
            Ainda não temos as coordenadas desta zona. A mostrar profissionais de {place}.
          </Caption>
        ) : null}
        {!hasLocation ? (
          <Banner className="mt-3">
            Define a tua zona para veres a distância até cada profissional.
          </Banner>
        ) : null}
        <View className="mt-4">
          {providers.isLoading ? <View><SkeletonList rows={3} /></View> : null}
          <ErrorMessage
            message={providers.error ? errorMessage(providers.error, "Não foi possível carregar os profissionais.") : null}
            onRetry={() => void providers.refetch()}
          />
          {!providers.isLoading && !providers.error && items.length === 0 ? (
            <Banner>
              Ainda não encontrámos profissionais nesta zona. Podes procurar em todas as zonas ou publicar um pedido.
            </Banner>
          ) : null}
          {items.map((provider) => {
            const modes = new Set(provider.services.map((service) => service.serviceMode));
            const badges: Array<"establishment" | "domicile"> = [];
            if (modes.has("ESTABLISHMENT") || modes.has("BOTH")) badges.push("establishment");
            if (modes.has("DOMICILE") || modes.has("BOTH")) badges.push("domicile");
            return (
            <PersonRow
              key={provider.id}
              name={provider.displayName}
              meta={nearbyMeta(provider)}
              badges={badges}
              rating={
                provider.rating === null
                  ? "Ainda sem avaliações"
                  : `★ ${provider.rating.toLocaleString("pt-AO")} (${provider.reviewCount})${provider.isVerified ? " · Verificado" : ""}`
              }
              note={provider.minPriceKz !== null ? `Desde ${provider.minPriceKz.toLocaleString("pt-AO")} Kz` : undefined}
              image={provider.photoUrl}
              onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId: provider.id } })}
            />
            );
          })}
        </View>

        {items.length > 0 ? (
          <RowLink
            title="Ver todos"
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
          onPress={() => useDrawerStore.getState().openRequest()}
        />
      </Page>
    </DesignScreen>
  );
}
