import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import {
  AppBar,
  Banner,
  Body,
  Caption,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { LocationMap } from "../../../shared/components/LocationMap";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { bookingModalityLabel } from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";
import { proposalScheduleLabel, proposalStatusLabel } from "../../../shared/utils/proposals";

export default function AdminDetalheDoPedido() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const request = useApiQuery(["admin", "request", id], () => requestsApi.get(id), { enabled: Boolean(id) });
  const data = request.data;

  return (
    <DesignScreen>
      <AppBar title="Detalhe do pedido" back onBack={() => router.push(routeFor("A08"))} />
      <Page>
        {request.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={
            request.error
              ? errorMessage(request.error, "Não foi possível carregar o pedido.")
              : !id
                ? "O pedido não foi identificado."
                : null
          }
          onRetry={() => void request.refetch()}
        />

        {data ? (
          <>
            <Banner>
              {data.status === "open" ? "Em aberto" : "Concluído"} · {data.category.name}
            </Banner>
            <Title className="mt-4">{data.title}</Title>
            <Body className="mt-2 text-muted">
              {data.customer?.fullName ?? "Cliente"} · {bookingModalityLabel(data.modality)}
            </Body>
            <Caption className="mt-2">{data.description}</Caption>

            <Text className="mt-5 text-[15px] font-body-semibold text-ink">Pedido</Text>
            <Card className="mt-2">
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Data desejada</Text>
                <Text className="text-[13px] font-body-semibold text-ink">{data.desiredDate}</Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Zona</Text>
                <Text className="flex-1 pl-4 text-right text-[13px] font-body-semibold text-ink">
                  {data.city}, {data.neighborhood}
                </Text>
              </View>
              <View className="flex-row justify-between py-1">
                <Text className="text-[13px] text-muted font-body">Propostas</Text>
                <Text className="text-[13px] font-body-semibold text-ink">{data.proposalCount}</Text>
              </View>
            </Card>

            <LocationMap location={data.location} title="Zona do pedido" />

            <Text className="mt-3 text-[15px] font-body-semibold text-ink">Propostas recebidas</Text>
            {data.proposals.length === 0 ? (
              <Body className="mt-2 text-muted">Ainda não há propostas para este pedido.</Body>
            ) : (
              <View className="mt-2">
                {data.proposals.map((proposal) => (
                  <Card key={proposal.id}>
                    <View className="flex-row items-start justify-between">
                      <Text className="flex-1 pr-3 text-[15px] font-body-semibold text-ink">
                        {proposal.provider.displayName}
                      </Text>
                      <Text className="text-[12px] font-body-semibold text-primary">
                        {proposalStatusLabel(proposal.status)}
                      </Text>
                    </View>
                    <Text className="mt-2 text-[15px] font-body-bold text-primary">{formatKz(proposal.priceKz)}</Text>
                    <Caption className="mt-1">
                      {proposalScheduleLabel(proposal)}
                      {proposal.provider.isVerified ? " · Profissional verificado" : ""}
                    </Caption>
                    <Body className="mt-2 text-[13px]">{proposal.message}</Body>
                  </Card>
                ))}
              </View>
            )}

            <PrimaryButton label="Voltar aos pedidos" className="mt-3" onPress={() => router.push(routeFor("A08"))} />
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
