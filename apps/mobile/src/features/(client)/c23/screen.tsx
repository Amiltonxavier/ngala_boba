import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import {
  averageRating,
  canAcceptProposal,
  proposalScheduleLabel,
  proposalStatusLabel,
  proposalValidityLabel,
} from "../../../shared/utils/proposals";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ShareButton } from "../../../shared/components/ShareButton";
import { RequestImages } from "../../../shared/components/RequestImages";
import { LocationMap } from "../../../shared/components/LocationMap";
import { serviceModeLabel } from "../../../shared/utils/serviceMode";

export default function ClientCompararPropostas() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const request = useApiQuery(["request", requestId], () => requestsApi.get(requestId!), { enabled: Boolean(requestId) });
  const data = request.data;
  const proposals = data ? [...data.proposals].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending")) : [];

  return (
    <DesignScreen>
      <AppBar title="Comparar propostas" back onBack={() => router.push(routeFor("C22"))} />
      <Page>
        <Title>Propostas para o teu pedido.</Title>
        {request.isLoading ? <ActivityIndicator className="mt-5" /> : null}
        <ErrorMessage
          message={
            request.error
              ? errorMessage(request.error, "Não foi possível carregar as propostas.")
              : !requestId
                ? "Selecciona um pedido para consultar as propostas."
                : null
          }
          onRetry={() => void request.refetch()}
        />
        {data ? (
          <Text className="mt-3 text-[15px] text-muted">
            {data.title} · {data.desiredDate}
          </Text>
        ) : null}
        {data ? <Text className="mt-1 text-[13px] font-medium text-primary">{serviceModeLabel(data.serviceMode)}</Text> : null}
        {data ? <RequestImages images={data.images} className="mt-4" /> : null}
        {data ? <LocationMap location={data.location} title="Zona do pedido" /> : null}
        {data?.status === "closed" ? (
          <Banner className="mt-4">Este pedido já está concluído. As propostas pendentes deixaram de estar disponíveis.</Banner>
        ) : null}
        {data && proposals.length === 0 ? <Banner className="mt-4">Ainda não recebeste propostas para este pedido.</Banner> : null}

        {proposals.map((proposal) => {
          const rating = averageRating(proposal.provider.reviews);
          const acceptable = data ? canAcceptProposal(proposal.status, data.status) : false;
          return (
            <View className="mt-4" key={proposal.id}>
              <Card
                onPress={
                  acceptable
                    ? () => router.push({ pathname: String(routeFor("C43")), params: { requestId, proposalId: proposal.id } })
                    : undefined
                }
              >
                <View className="flex-row items-start justify-between">
                  <Text className="flex-1 text-[17px] font-bold text-ink">
                    {proposal.provider.displayName}
                    {proposal.provider.isVerified ? " · Verificado" : ""}
                  </Text>
                  <Text className="ml-2 text-[12px] font-semibold text-muted">{proposalStatusLabel(proposal.status)}</Text>
                </View>
                <Text className="mt-2 text-[13px] text-muted">
                  {rating === null ? "Ainda sem avaliações" : `★ ${rating.toLocaleString("pt-AO")}`} ·{" "}
                  {proposalScheduleLabel(proposal)}
                </Text>
                <Text className="mt-2 text-[18px] font-bold text-primary">
                  {Number(proposal.priceKz).toLocaleString("pt-AO")} Kz
                </Text>
                {proposal.message ? <Text className="mt-2 text-[13px] text-muted">{proposal.message}</Text> : null}
                <Text className="mt-2 text-[12px] text-muted">Válida até {proposalValidityLabel(proposal.validUntil)}</Text>
                {!acceptable ? (
                  <Text className="mt-2 text-[12px] font-medium text-muted">
                    {proposal.status === "pending" ? "Pedido concluído" : "Esta proposta já não pode ser aceite"}
                  </Text>
                ) : null}
              </Card>
            </View>
          );
        })}
        {data ? (
          <ShareButton kind="request" targetId={data.id} title={data.title} canManage className="mt-4" />
        ) : null}
      </Page>
    </DesignScreen>
  );
}
