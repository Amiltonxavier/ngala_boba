import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, RowLink, SecondaryButton, Segmented, TabBar, Title } from "../../../shared/components/design";
import { requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientOsMeusPedidos() {
  const token = useSessionStore((state) => state.accessToken);
  const requests = useApiQuery(["requests", "mine"], requestsApi.mine, { enabled: Boolean(token) });
  return <DesignScreen tabBar={<TabBar active="C22" />}>
    <AppBar title="Os meus pedidos" />
    <Page>
      <Title>Propostas à tua medida.</Title>
      <View className="mt-4"><Segmented items={["Em aberto", "Concluídos"]} active="Em aberto" /></View>
      {requests.isLoading ? <ActivityIndicator className="mt-5" /> : null}
      <ErrorMessage message={requests.error instanceof Error ? requests.error.message : null} />
      {!token ? <Banner className="mt-4">Inicia sessão para consultar os teus pedidos.</Banner> : null}
      {token && !requests.isLoading && requests.data?.length === 0 ? <Banner className="mt-4">Ainda não publicaste pedidos. Podes começar agora.</Banner> : null}
      {requests.data?.map((request) => <View className="mt-4" key={request.id}>
        <Card onPress={() => router.push(routeFor("C23"))}>
          <Text className="text-[17px] font-bold text-ink">{request.title}</Text>
          <Text className="mt-2 text-[13px] text-muted">{request.category.name} · {request.city}, {request.neighborhood} · {request.desiredDate.slice(0, 10)}</Text>
          <Text className="mt-2 text-[15px] font-semibold text-primary">{request._count.proposals} propostas</Text>
        </Card>
      </View>)}
      <RowLink title="Comparar propostas" subtitle="Abre um pedido para rever as respostas recebidas" onPress={() => router.push(routeFor("C23"))} />
      <SecondaryButton label="Publicar novo pedido" className="mt-1" onPress={() => router.push(routeFor("C19"))} />
    </Page>
  </DesignScreen>;
}
