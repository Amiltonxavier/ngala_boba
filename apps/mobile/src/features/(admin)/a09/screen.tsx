import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { AppBar, Body, DesignScreen, Page, RowLink, Segmented, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminTicket } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { ticketStatusLabel } from "../../../shared/utils/admin";

const FILTERS = ["Abertas", "Resolvidas", "Todas"] as const;
const STATUS = { Abertas: "open", Resolvidas: "resolved", Todas: undefined } as const;

const createdLabel = (value: string) =>
  new Date(value).toLocaleString("pt-AO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminModeracaoEDenuncias() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Abertas");
  const tickets = usePaginatedQuery<AdminTicket>(
    ["admin", "tickets", filter],
    ({ limit, cursor }) => adminApi.tickets({ limit, cursor, status: STATUS[filter] }),
  );

  return (
    <DesignScreen>
      <AppBar title="Moderação e denúncias" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Uma comunidade segura.</Title>
        <Body className="mt-2 text-muted">Denúncias enviadas por clientes e profissionais.</Body>

        <View className="mt-4">
          <Segmented items={[...FILTERS]} active={filter} onChange={(value) => setFilter(value as (typeof FILTERS)[number])} />
        </View>

        {tickets.isLoading ? <View className="mt-5"><SkeletonList rows={4} /></View> : null}
        {tickets.error ? (
          <View className="mt-4">
            <ErrorMessage
              message={errorMessage(tickets.error, "Não foi possível carregar as denúncias.")}
              onRetry={() => void tickets.refetch()}
            />
          </View>
        ) : null}
        {!tickets.isLoading && !tickets.error && tickets.items.length === 0 ? (
          <Body className="mt-4 text-muted">Sem denúncias neste filtro.</Body>
        ) : null}

        <View className="mt-4">
          {tickets.items.map((ticket) => (
            <RowLink
              key={ticket.id}
              title={ticket.subject}
              subtitle={`${ticket.user?.fullName ?? "Utilizador"} · ${createdLabel(ticket.createdAt)}`}
              right={<Text className="text-[12px] font-body-semibold text-primary">{ticketStatusLabel(ticket.status)}</Text>}
              onPress={() =>
                router.push({ pathname: routeFor("A12") as string, params: { id: ticket.id } })
              }
            />
          ))}
        </View>

        {tickets.hasMore ? (
          <RowLink
            title={tickets.isFetchingNextPage ? "A carregar…" : "Ver mais denúncias"}
            subtitle={`${tickets.total} registos`}
            onPress={tickets.loadMore}
          />
        ) : null}

        <RowLink
          title="Relatórios operacionais"
          subtitle="Denúncias, reservas e comunidade"
          onPress={() => router.push(routeFor("A11"))}
        />
        <RowLink
          title="Gestão de utilizadores"
          subtitle="Perfis envolvidos nas denúncias"
          onPress={() => router.push(routeFor("A02"))}
        />
      </Page>
    </DesignScreen>
  );
}
