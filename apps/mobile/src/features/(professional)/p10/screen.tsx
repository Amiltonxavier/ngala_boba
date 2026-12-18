import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { Image } from "expo-image";
import { AppBar, Banner, Card, DesignScreen, Page, RowLink, Segmented, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi, type Proposal, type RequestInboxItem } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { formatKz } from "../../../shared/utils/services";
import { formatDateLabel } from "../../../shared/utils/availability";
import { bookingModalityLabel } from "../../../shared/utils/bookings";
import {
  proposalScheduleLabel,
  proposalStatusLabel,
} from "../../../shared/utils/proposals";

const SEGMENTS = ["Disponíveis", "Minhas propostas"] as const;
type Segment = (typeof SEGMENTS)[number];

export default function ProfessionalPedidosNaTuaZona() {
  const [segment, setSegment] = useState<Segment>("Disponíveis");
  const inbox = usePaginatedQuery<RequestInboxItem>(["requests", "inbox"], ({ limit, cursor }) =>
    requestsApi.inbox({ limit, cursor }),
  );
  const sent = usePaginatedQuery<Proposal>(["proposals", "sent"], ({ limit, cursor }) =>
    requestsApi.proposalsSent({ limit, cursor }),
  );

  const proposedRequestIds = new Set(
    sent.items.map((proposal) => proposal.requestId).filter(Boolean),
  );
  const available = inbox.items.filter((item) => !proposedRequestIds.has(item.request.id));

  return (
    <DesignScreen>
      <AppBar title="Pedidos na tua zona" />
      <Page>
        <Title>Novas oportunidades.</Title>

        <View className="mt-4">
          <Segmented
            items={[...SEGMENTS]}
            active={segment}
            onChange={(item) => setSegment(item as Segment)}
          />
        </View>

        {segment === "Disponíveis" && inbox.isLoading ? (
          <View className="mt-6"><SkeletonList rows={3} /></View>
        ) : null}
        {segment === "Minhas propostas" && sent.isLoading ? (
          <View className="mt-6"><SkeletonList rows={3} /></View>
        ) : null}

        {segment === "Disponíveis" && inbox.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(inbox.error, "Não foi possível carregar os pedidos.")}
              onRetry={() => void inbox.refetch()}
            />
          </View>
        ) : null}
        {segment === "Minhas propostas" && sent.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(sent.error, "Não foi possível carregar as propostas.")}
              onRetry={() => void sent.refetch()}
            />
          </View>
        ) : null}

        {segment === "Disponíveis" ? (
          <View className="mt-4">
            {!inbox.isLoading && !inbox.error && available.length === 0 ? (
              <View className="rounded-2xl bg-tile p-4">
                <Text className="text-[13px] font-body-semibold text-primary">
                  Sem pedidos disponíveis agora.
                </Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-primary font-body">
                  Os pedidos compatíveis com a tua zona e categoria aparecem aqui.
                </Text>
              </View>
            ) : null}

            {available.map(({ request }) => (
              <Card
                key={request.id}
                onPress={() =>
                  router.push({ pathname: String(routeFor("P11")), params: { id: request.id } })
                }
              >
                <View className="flex-row gap-3">
                  {request.images[0] ? (
                    <Image
                      source={{ uri: request.images[0].url }}
                      style={{ width: 64, height: 64, borderRadius: 12 }}
                      contentFit="cover"
                    />
                  ) : null}
                  <View className="flex-1">
                    <Text className="text-[16px] font-body-bold text-ink">{request.title}</Text>
                    <Text className="mt-2 text-[13px] text-muted font-body">
                      {request.category.name} · {formatDateLabel(request.desiredDate.slice(0, 10))}
                    </Text>
                    <Text className="mt-1 text-[13px] text-muted font-body">
                      {request.neighborhood}, {request.city} · {bookingModalityLabel(request.modality)}
                    </Text>
                  </View>
                </View>
                <Text className="mt-2 text-[13px] leading-[20px] text-ink font-body" numberOfLines={2}>
                  {request.description}
                </Text>
              </Card>
            ))}

            {inbox.hasMore ? (
              <RowLink
                title={inbox.isFetchingNextPage ? "A carregar…" : "Ver mais pedidos"}
                subtitle={`${inbox.total} pedidos compatíveis`}
                onPress={inbox.loadMore}
              />
            ) : null}
          </View>
        ) : (
          <View className="mt-4">
            {!sent.isLoading && !sent.error && sent.items.length === 0 ? (
              <View className="rounded-2xl bg-tile p-4">
                <Text className="text-[13px] font-body-semibold text-primary">
                  Ainda não enviaste propostas.
                </Text>
                <Text className="mt-1 text-[13px] leading-[18px] text-primary font-body">
                  Abre um pedido disponível e apresenta o teu preço e horário.
                </Text>
              </View>
            ) : null}

            {sent.items.map((proposal) => (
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
                  <Text className="flex-1 text-[16px] font-body-bold text-ink">
                    {proposal.request?.title ?? "Pedido"}
                  </Text>
                  <Text className="text-[12px] font-body-semibold text-primary">
                    {proposalStatusLabel(proposal.status)}
                  </Text>
                </View>
                <Text className="mt-2 text-[13px] text-muted font-body">
                  {proposal.request
                    ? `${formatDateLabel(proposal.request.desiredDate.slice(0, 10))} · ${proposal.request.neighborhood}`
                    : "Pedido"}
                </Text>
                <Text className="mt-2 text-[15px] font-body-semibold text-primary">
                  {formatKz(proposal.priceKz)} · {proposalScheduleLabel(proposal)}
                </Text>
              </Card>
            ))}

            {sent.hasMore ? (
              <RowLink
                title={sent.isFetchingNextPage ? "A carregar…" : "Ver mais propostas"}
                onPress={sent.loadMore}
              />
            ) : null}
          </View>
        )}

        <RowLink
          className="mt-3"
          title="Ver propostas enviadas"
          subtitle="Acompanha respostas e estados"
          onPress={() => router.push(routeFor("P13"))}
        />

        <Banner>
          Vês apenas a zona. O atendimento é no estabelecimento; a morada exacta é combinada
          depois de a proposta ser contratada.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
