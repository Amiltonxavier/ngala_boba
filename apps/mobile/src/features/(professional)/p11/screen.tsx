import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { RequestImages } from "../../../shared/components/RequestImages";
import { LocationMap } from "../../../shared/components/LocationMap";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { errorMessage } from "../../../shared/utils/errors";
import { formatDateLabel } from "../../../shared/utils/availability";
import { bookingModalityLabel } from "../../../shared/utils/bookings";
import { formatKz } from "../../../shared/utils/services";
import {
  proposalScheduleLabel,
  proposalStatusLabel,
  proposalStatusMessage,
  proposalValidityLabel,
} from "../../../shared/utils/proposals";

export default function ProfessionalDetalhesDoPedido() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const requestId = typeof params.id === "string" ? params.id : (params.id?.[0] ?? null);

  const request = useQuery({
    queryKey: ["request", requestId],
    queryFn: () => requestsApi.get(requestId as string),
    enabled: Boolean(requestId),
  });
  const proposals = useQuery({
    queryKey: ["request", requestId, "proposals"],
    queryFn: () => requestsApi.requestProposals(requestId as string, { limit: 20 }),
    enabled: Boolean(requestId),
  });
  const ownProposal = proposals.data?.items[0] ?? null;
  const loading = request.isLoading || proposals.isLoading;
  const back = () => router.push(routeFor("P10"));

  return (
    <DesignScreen>
      <AppBar title="Detalhes do pedido" back onBack={back} />
      <Page>
        {!requestId ? (
          <ErrorMessage message="Pedido inválido. Volta à lista e escolhe um pedido." />
        ) : null}

        {loading && requestId ? <ActivityIndicator className="mt-6" /> : null}

        {request.error ? (
          <ErrorMessage
            message={errorMessage(request.error, "Não foi possível carregar o pedido.")}
            onRetry={() => void request.refetch()}
          />
        ) : null}
        {proposals.error ? (
          <ErrorMessage
            message={errorMessage(proposals.error, "Não foi possível verificar a tua proposta.")}
            onRetry={() => void proposals.refetch()}
          />
        ) : null}

        {request.data ? (
          <>
            <Title>{request.data.title}</Title>
            <Body className="mt-2 text-muted">
              {request.data.customer?.fullName ?? "Cliente"} · {request.data.category.name}
            </Body>

            <Card className="mt-4">
              <Text className="text-[15px] font-semibold text-ink">
                {request.data.neighborhood}, {request.data.city} ·{" "}
                {bookingModalityLabel(request.data.modality)}
              </Text>
              <Text className="mt-2 text-[15px] text-muted">
                {formatDateLabel(request.data.desiredDate.slice(0, 10))}
              </Text>
              <Text className="mt-2 text-[13px] text-muted">
                {request.data.proposalCount === 1
                  ? "1 proposta recebida"
                  : `${request.data.proposalCount} propostas recebidas`}
              </Text>
            </Card>

            <Card>
              <Text className="text-[15px] leading-[22px] text-ink">
                “{request.data.description}”
              </Text>
            </Card>

            <RequestImages images={request.data.images} className="mt-1" />

            <LocationMap location={request.data.location} title="Zona do pedido" />

            <Banner>
              O atendimento é no estabelecimento. A morada exacta é combinada depois de a proposta
              ser contratada.
            </Banner>

            {ownProposal ? (
              <Card className="mt-4">
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="text-[15px] font-bold text-ink">A tua proposta</Text>
                  <Text className="text-[13px] font-semibold text-primary">
                    {proposalStatusLabel(ownProposal.status)}
                  </Text>
                </View>
                <Text className="mt-2 text-[15px] font-semibold text-primary">
                  {formatKz(ownProposal.priceKz)} · {proposalScheduleLabel(ownProposal)}
                </Text>
                <Text className="mt-1 text-[13px] text-muted">
                  Válida até {formatDateLabel(proposalValidityLabel(ownProposal.validUntil))}
                </Text>
                <Text className="mt-3 text-[14px] leading-[20px] text-ink">
                  {ownProposal.message}
                </Text>
                <Text className="mt-3 text-[13px] leading-[18px] text-muted">
                  {proposalStatusMessage(ownProposal.status)}
                </Text>
              </Card>
            ) : null}

            {!ownProposal && request.data.status === "open" ? (
              <PrimaryButton
                label="Enviar uma proposta"
                className="mt-4"
                onPress={() =>
                  router.push({
                    pathname: String(routeFor("P12")),
                    params: { id: request.data.id },
                  })
                }
              />
            ) : null}

            {!ownProposal && request.data.status !== "open" ? (
              <Banner tone="warm" className="mt-4">
                Este pedido já está encerrado e não aceita novas propostas.
              </Banner>
            ) : null}

            {ownProposal ? (
              <SecondaryButton
                label="Ver todas as propostas"
                className="mt-4"
                onPress={() => router.push(routeFor("P13"))}
              />
            ) : null}
          </>
        ) : null}

        <SecondaryButton label="Voltar aos pedidos" className="mt-3" onPress={back} />
      </Page>
    </DesignScreen>
  );
}
