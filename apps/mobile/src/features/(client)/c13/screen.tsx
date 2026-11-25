import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAvaliacoesProfissional() {
  const { providerId } = useLocalSearchParams<{ providerId?: string }>();
  const provider = useApiQuery(["providers", "reviews", providerId], () => providersApi.get(providerId!), { enabled: Boolean(providerId) });
  const profile = provider.data;
  return <DesignScreen>
    <AppBar title="Avaliações" back onBack={() => router.back()} />
    <Page>
      {provider.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={provider.error instanceof Error ? provider.error.message : (!providerId ? "Abre esta página a partir do perfil de um profissional." : null)} />
      {profile ? <>
        <Title>{profile.displayName}</Title>
        <Text className="mt-2 text-[15px] text-muted">{profile.rating === null ? "Ainda sem avaliações" : `★ ${profile.rating.toLocaleString("pt-AO")} · ${profile.reviewCount} avaliações`}</Text>
        <Banner className="mt-4">As avaliações são publicadas apenas após a conclusão de uma reserva.</Banner>
        {profile.portfolio.length === 0 ? <Banner className="mt-3">O portefólio não está disponível nesta versão.</Banner> : null}
        {profile.reviews.map((review) => <View key={review.id} className="mt-3"><Card>
          <Text className="text-[16px] font-semibold text-ink">{"★".repeat(review.rating)}</Text>
          <Text className="mt-2 text-[14px] leading-[20px] text-muted">{review.comment}</Text>
          <Text className="mt-2 text-[12px] text-muted">Cliente verificada</Text>
        </Card></View>)}
      </> : null}
      <PrimaryButton label="Voltar ao perfil" className="mt-5" disabled={!providerId} onPress={() => router.push({ pathname: String(routeFor("C11")), params: { providerId } })} />
    </Page>
  </DesignScreen>;
}
