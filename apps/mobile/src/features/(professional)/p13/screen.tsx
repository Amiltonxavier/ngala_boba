import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  RowLink,
  SecondaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { NotificationTabBar } from "../../../shared/components/NotificationTabBar";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi, type Proposal } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { formatDateLabel } from "../../../shared/utils/availability";
import { formatKz } from "../../../shared/utils/services";
import {
  proposalScheduleLabel,
  proposalStatusLabel,
  proposalValidityLabel,
} from "../../../shared/utils/proposals";

const SEGMENTS = ["Todas", "Contratadas"] as const;
type Segment = (typeof SEGMENTS)[number];

function statusClass(status: Proposal["status"]): string {
  if (status === "accepted") return "text-primary";
  if (status === "rejected") return "text-error";
  return "text-muted";
}

export default function ProfessionalAsMinhasPropostas() {
  const params = useLocalSearchParams<{ created?: string }>();
  const [segment, setSegment] = useState<Segment>("Todas");
  const sent = usePaginatedQuery<Proposal>(["proposals", "sent"], ({ limit, cursor }) =>
    requestsApi.proposalsSent({ limit, cursor }),
  );
  const proposals = segment === "Contratadas"
    ? sent.items.filter((proposal) => proposal.status === "accepted")
    : sent.items;

  return (
    <DesignScreen tabBar={<NotificationTabBar active="P10" />}>
      <AppBar title="As minhas propostas" back onBack={() => router.push(routeFor("P10"))} />
      <Page>
        <Title>Cada proposta, um estado.</Title>

        {params.created === "1" ? (
          <Banner className="mt-4">Proposta enviada. A cliente foi notificada.</Banner>
        ) : null}

        <View className="mt-4">
          <Segmented
            items={[...SEGMENTS]}
            active={segment}
            onChange={(item) => setSegment(item as Segment)}
          />
        </View>

        {sent.isLoading ? <ActivityIndicator className="mt-6" /> : null}

        {sent.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(sent.error, "Não foi possível carregar as propostas.")}
              onRetry={() => void sent.refetch()}
            />
          </View>
        ) : null}

        {!sent.isLoading && !sent.error && proposals.length === 0 ? (
          <View className="mt-4 rounded-[16px] bg-soft p-4">
            <Text className="text-[14px] font-semibold text-primary">
              {segment === "Contratadas"
                ? "Ainda não tens propostas contratadas."
                : "Ainda não enviaste propostas."}
            </Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-primary">
              Os pedidos compatíveis com a tua zona aparecem em “Pedidos”.
            </Text>
          </View>
        ) : null}

        <View className="mt-4">
          {proposals.map((proposal) => (
            <Card
              key={proposal.id}
              onPress={() =>
                router.push({
                  pathname: String(routeFor("P11")),
                  params: { id: proposal.requestId },
                })
              }
            >
              <View className="flex-row items-start justify-between gap-2">
                <Text className="flex-1 text-[17px] font-bold text-ink">
                  {proposal.request?.title ?? "Pedido"}
                </Text>
                <Text className={`text-[13px] font-semibold ${statusClass(proposal.status)}`}>
                  {proposalStatusLabel(proposal.status)}
                </Text>
              </View>

              <Text className="mt-2 text-[13px] text-muted">
                {proposal.request
                  ? `${formatDateLabel(proposal.request.desiredDate.slice(0, 10))} · ${proposal.request.neighborhood}, ${proposal.request.city}`
                  : "Pedido"}
              </Text>

              <Text className="mt-2 text-[16px] font-bold text-primary">
                {formatKz(proposal.priceKz)} · {proposalScheduleLabel(proposal)}
              </Text>
              <Text className="mt-1 text-[12px] text-muted">
                Válida até {formatDateLabel(proposalValidityLabel(proposal.validUntil))}
              </Text>

              <Text className="mt-3 text-[14px] leading-[20px] text-ink" numberOfLines={2}>
                {proposal.message}
              </Text>
            </Card>
          ))}
        </View>

        {sent.hasMore ? (
          <RowLink
            title={sent.isFetchingNextPage ? "A carregar…" : "Ver mais propostas"}
            onPress={sent.loadMore}
          />
        ) : null}

        <SecondaryButton
          label="Ver novos pedidos"
          className="mt-1"
          onPress={() => router.push(routeFor("P10"))}
        />
      </Page>
    </DesignScreen>
  );
}
