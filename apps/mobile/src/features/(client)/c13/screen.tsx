import { colors } from "../../../theme/tokens";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, SecondaryButton, Title, Icon } from "../../../shared/components/design";
import { providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAvaliacoesProfissional() {
  const { providerId } = useLocalSearchParams<{ providerId?: string }>();
  const provider = useApiQuery(["providers", providerId], () => providersApi.get(providerId!), { enabled: Boolean(providerId) });
  const reviews = usePaginatedQuery(["providers", "reviews", providerId], (page) => providersApi.reviews(providerId!, page), { enabled: Boolean(providerId) });
  const profile = provider.data;
  return <DesignScreen>
    <AppBar title="Avaliações" back onBack={() => router.back()} />
    <Page>
      {provider.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
      <ErrorMessage
        message={provider.error ? errorMessage(provider.error, "Não foi possível carregar o profissional.") : (!providerId ? "Abre esta página a partir do perfil de um profissional." : null)}
        onRetry={() => void provider.refetch()}
      />
      {profile ? <>
        <Title>{profile.displayName}</Title>
        <Text className="mt-2 text-[15px] text-muted font-body">{profile.rating === null ? "Ainda sem avaliações" : `${profile.rating.toLocaleString("pt-AO")} · ${profile.reviewCount} avaliações`}</Text>
        <Banner className="mt-4">As avaliações são publicadas apenas após a conclusão de uma reserva.</Banner>
        {profile.portfolio.length === 0 ? <Banner className="mt-3">O portefólio não está disponível nesta versão.</Banner> : null}
      </> : null}
      {reviews.isLoading ? <View className="mt-4"><SkeletonList rows={3} /></View> : null}
      <ErrorMessage
        message={reviews.error ? errorMessage(reviews.error, "Não foi possível carregar as avaliações.") : null}
        onRetry={() => void reviews.refetch()}
      />
      {!reviews.isLoading && !reviews.error && providerId && reviews.items.length === 0 ? <Banner className="mt-3">Este profissional ainda não tem avaliações publicadas.</Banner> : null}
      {reviews.items.map((review) => <View key={review.id} className="mt-3"><Card>
        <View style={{ flexDirection: "row" }}>{Array.from({ length: review.rating }).map((_, i) => <Icon key={i} name="star" size={16} tint={colors.amber} />)}</View>
        <Text className="mt-2 text-[13px] leading-[20px] text-muted font-body">{review.comment}</Text>
        <Text className="mt-2 text-[12px] text-muted font-body">{review.customer?.fullName ?? "Cliente verificado"}</Text>
      </Card></View>)}
      {reviews.hasMore ? <SecondaryButton
        label={reviews.isFetchingNextPage ? "A carregar…" : "Carregar mais avaliações"}
        className="mt-2"
        loading={reviews.isFetchingNextPage}
        onPress={reviews.loadMore}
      /> : null}
      <PrimaryButton label="Voltar ao perfil" className="mt-5" disabled={!providerId} onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId } })} />
    </Page>
  </DesignScreen>;
}
