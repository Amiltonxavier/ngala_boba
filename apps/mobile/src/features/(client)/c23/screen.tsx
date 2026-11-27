import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, Title } from "../../../shared/components/design";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

type RequestWithProposals = { title: string; desiredDate: string; proposals: Array<{ id: string; priceKz: number; startTime?: string | null; message?: string | null; provider: { displayName: string; isVerified: boolean; reviews: Array<{ rating: number }> } }> };

export default function ClientCompararPropostas() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const request = useApiQuery(["request", requestId], () => requestsApi.get(requestId!), { enabled: Boolean(requestId) });
  const data = request.data as RequestWithProposals | undefined;
  return <DesignScreen>
    <AppBar title="Comparar propostas" back onBack={() => router.push(routeFor("C22"))} />
    <Page>
      <Title>Propostas para o teu pedido.</Title>
      {request.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={request.error instanceof Error ? request.error.message : (!requestId ? "Selecciona um pedido para consultar as propostas." : null)} />
      {data ? <Text className="mt-3 text-[15px] text-muted">{data.title} · {data.desiredDate}</Text> : null}
      {data?.proposals.length === 0 ? <Banner className="mt-4">Ainda não recebeste propostas para este pedido.</Banner> : null}
      {data?.proposals.map((proposal) => {
        const rating = proposal.provider.reviews.length ? proposal.provider.reviews.reduce((sum, review) => sum + review.rating, 0) / proposal.provider.reviews.length : null;
        return <View className="mt-4" key={proposal.id}><Card onPress={() => router.push({ pathname: String(routeFor("C43")), params: { requestId, proposalId: proposal.id } })}>
          <Text className="text-[17px] font-bold text-ink">{proposal.provider.displayName}{proposal.provider.isVerified ? " · Verificado" : ""}</Text>
          <Text className="mt-2 text-[13px] text-muted">{rating === null ? "Ainda sem avaliações" : `★ ${rating.toLocaleString("pt-AO")}`} · {proposal.startTime ?? "Horário a combinar"}</Text>
          <Text className="mt-2 text-[18px] font-bold text-primary">{Number(proposal.priceKz).toLocaleString("pt-AO")} Kz</Text>
          {proposal.message ? <Text className="mt-2 text-[13px] text-muted">{proposal.message}</Text> : null}
        </Card></View>;
      })}
    </Page>
  </DesignScreen>;
}
