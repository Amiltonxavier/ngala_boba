import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Pressable, Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { RequestImages } from "../../../shared/components/RequestImages";
import { LocationMap } from "../../../shared/components/LocationMap";
import { Skeleton, SkeletonList } from "../../../shared/components/Skeleton";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { errorMessage } from "../../../shared/utils/errors";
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
  const back = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push(routeFor("P10"));
    }
  };

  const desiredDateLabel = request.data
    ? new Date(request.data.desiredDate).toLocaleDateString("pt-PT", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <DesignScreen>
      <AppBar title="Detalhes do pedido" back onBack={back} />
      <Page>
        {!requestId ? <ErrorMessage message="Pedido inválido. Volta à lista e escolhe um pedido." /> : null}

        {loading && requestId ? (
          <View className="mt-6 gap-3">
            <Skeleton height={20} width="60%" />
            <Skeleton height={14} width="40%" />
            <Skeleton height={80} />
            <Skeleton height={140} />
            <SkeletonList rows={3} />
          </View>
        ) : null}

        {request.error ? (
          <ErrorMessage message={errorMessage(request.error, "Não foi possível carregar o pedido.")} onRetry={() => void request.refetch()} />
        ) : null}
        {proposals.error ? (
          <ErrorMessage message={errorMessage(proposals.error, "Não foi possível verificar a tua proposta.")} onRetry={() => void proposals.refetch()} />
        ) : null}

        {request.data ? (
          <>
            <View className="mt-2 flex-row items-center justify-between">
              <View className="rounded-full bg-tile px-3 py-1">
                <Text className="text-[13px] font-body-semibold text-primary">
                  {request.data.status === "open" ? "● Aberto" : `● ${request.data.status}`}
                </Text>
              </View>
              <Text className="text-[13px] text-muted font-body">
                {request.data.proposalCount === 1 ? "1 proposta" : `${request.data.proposalCount} propostas`}
              </Text>
            </View>

            <Title className="mt-4">{request.data.title}</Title>
            <View className="mt-2 flex-row items-center gap-2">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-tile">
                <Text className="text-[13px] font-body-bold text-primary">
                  {(request.data.customer?.fullName ?? "C").charAt(0).toUpperCase()}
                </Text>
              </View>
              <Body className="text-muted">
                Pedido de <Text className="font-body-bold text-ink">{request.data.customer?.fullName ?? "Cliente"}</Text>
              </Body>
            </View>
            <View className="mt-2 self-start rounded-full bg-tile px-3 py-1">
              <Text className="text-[12px] font-body-semibold text-primary">{request.data.category.name}</Text>
            </View>

            <Card className="mt-4">
              <View className="flex-row items-center justify-between py-2">
                <Text className="text-[13px] text-muted font-body">Data pretendida</Text>
                <Text className="text-[15px] font-body-bold text-ink">{desiredDateLabel}</Text>
              </View>
              <View className="h-px bg-line" />
              <View className="flex-row items-center justify-between py-2">
                <Text className="text-[13px] text-muted font-body">Zona</Text>
                <Text className="text-[15px] font-body-bold text-ink">
                  {request.data.neighborhood}, {request.data.city}
                </Text>
              </View>
              <View className="h-px bg-line" />
              <View className="flex-row items-center justify-between py-2">
                <Text className="text-[13px] text-muted font-body">Onde</Text>
                <Text className="text-[15px] font-body-bold text-ink">
                  {bookingModalityLabel(request.data.modality)}
                </Text>
              </View>
            </Card>

            <Card className="mt-4">
              <Text className="text-[15px] leading-[23px] text-ink font-body">{request.data.description}</Text>
            </Card>

            <RequestImages images={request.data.images} className="mt-1" />

            <LocationMap location={request.data.location} title="Zona do pedido" />

            {request.data.serviceMode === "ESTABLISHMENT" ? (
              <Banner className="mt-4">
                A morada exacta é combinada depois de a proposta ser contratada.
              </Banner>
            ) : null}

            {ownProposal ? (
              <Card className="mt-4">
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="text-[15px] font-body-bold text-ink">A tua proposta</Text>
                  <Text className="text-[13px] font-body-semibold text-primary">{proposalStatusLabel(ownProposal.status)}</Text>
                </View>
                <Text className="mt-2 text-[15px] font-body-semibold text-primary">
                  {formatKz(ownProposal.priceKz)} · {proposalScheduleLabel(ownProposal)}
                </Text>
                <Text className="mt-1 text-[13px] text-muted font-body">
                  Válida até {proposalValidityLabel(ownProposal.validUntil)}
                </Text>
                <Text className="mt-3 text-[13px] leading-[20px] text-ink font-body">{ownProposal.message}</Text>
                <Text className="mt-3 text-[13px] leading-[18px] text-muted font-body">{proposalStatusMessage(ownProposal.status)}</Text>
              </Card>
            ) : null}

            {!ownProposal && request.data.status === "open" ? (
              <View className="mt-4">
                <PrimaryButton
                  label="Enviar proposta"
                  onPress={() =>
                    router.push({ pathname: String(routeFor("P12")), params: { id: request.data.id } })
                  }
                />
              </View>
            ) : null}

            {!ownProposal && request.data.status !== "open" ? (
              <Banner tone="warm" className="mt-4">
                Este pedido já está encerrado e não aceita novas propostas.
              </Banner>
            ) : null}

            {ownProposal ? (
              <PrimaryButton
                label="Ver todas as propostas"
                className="mt-4"
                onPress={() => router.push(routeFor("P13"))}
              />
            ) : null}
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
