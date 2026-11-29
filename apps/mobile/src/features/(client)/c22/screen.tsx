import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, SecondaryButton, Segmented, TabBar, Title } from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { routeFor } from "../../../shared/constants/design/routes";
import { requestsApi } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useSessionStore } from "../../../store/sessionStore";

const tabs = ["Em aberto", "Concluídos"] as const;
const statusFor = (tab: (typeof tabs)[number]): "open" | "closed" => (tab === "Concluídos" ? "closed" : "open");

export default function ClientOsMeusPedidos() {
  const token = useSessionStore((state) => state.accessToken);
  const [active, setActive] = useState<(typeof tabs)[number]>("Em aberto");
  const status = statusFor(active);
  const requests = usePaginatedQuery(["requests", "mine", status], (page) => requestsApi.mine({ status, ...page }), {
    enabled: Boolean(token),
  });

  return (
    <DesignScreen tabBar={<TabBar active="C22" />}>
      <AppBar title="Os meus pedidos" />
      <Page>
        <Title>Propostas à tua medida.</Title>
        <View className="mt-4">
          <Segmented items={[...tabs]} active={active} onChange={(item) => setActive(item as (typeof tabs)[number])} />
        </View>
        {requests.isLoading ? <ActivityIndicator className="mt-5" /> : null}
        <ErrorMessage
          message={requests.error ? errorMessage(requests.error, "Não foi possível carregar os pedidos.") : null}
          onRetry={() => void requests.refetch()}
        />
        {!token ? <Banner className="mt-4">Inicia sessão para consultar os teus pedidos.</Banner> : null}
        {token && !requests.isLoading && !requests.error && requests.items.length === 0 ? (
          <Banner className="mt-4">
            {status === "open"
              ? "Não tens pedidos em aberto. Podes publicar um agora."
              : "Ainda não tens pedidos concluídos."}
          </Banner>
        ) : null}
        {requests.items.map((request) => (
          <View className="mt-4" key={request.id}>
            <Card onPress={() => router.push({ pathname: String(routeFor("C23")), params: { requestId: request.id } })}>
              <Text className="text-[17px] font-bold text-ink">{request.title}</Text>
              <Text className="mt-2 text-[13px] text-muted">
                {request.category.name} · {request.city}, {request.neighborhood} · {request.desiredDate.slice(0, 10)}
              </Text>
              <Text className="mt-2 text-[15px] font-semibold text-primary">
                {request._count.proposals} {request._count.proposals === 1 ? "proposta" : "propostas"} ·{" "}
                {request.status === "open" ? "Em aberto" : "Concluído"}
              </Text>
            </Card>
          </View>
        ))}
        {requests.hasMore ? (
          <SecondaryButton
            label={requests.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
            className="mt-1"
            disabled={requests.isFetchingNextPage}
            onPress={requests.loadMore}
          />
        ) : null}
        <SecondaryButton label="Publicar novo pedido" className="mt-1" onPress={() => router.push(routeFor("C19"))} />
      </Page>
    </DesignScreen>
  );
}
