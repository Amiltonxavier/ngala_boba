import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AppBar,
  Banner,
  DesignScreen,
  Eyebrow,
  Page,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { NotificationTabBar } from "../../../shared/components/NotificationTabBar";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import {
  notificationGroupLabel,
  notificationTimestamp,
  professionalNotificationDestination,
  unreadCountLabel,
} from "../../../shared/utils/notifications";
import { routeFor } from "../../../shared/constants/design/routes";
import { notificationsApi } from "../../../services";
import type { NotificationItem } from "../../../services/types";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useSessionStore } from "../../../store/sessionStore";

function NotificationRow({
  item,
  onOpen,
}: {
  item: NotificationItem;
  onOpen: (item: NotificationItem) => void;
}) {
  return (
    <RowLink
      title={item.title}
      subtitle={`${item.body} · ${notificationTimestamp(item.createdAt)}`}
      onPress={() => onOpen(item)}
      right={
        <View className="flex-row items-center gap-2">
          {!item.isRead ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
          <Text className="text-[24px] leading-[24px] text-muted">›</Text>
        </View>
      }
    />
  );
}

export default function ProfessionalNotificacoes() {
  const token = useSessionStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const notifications = usePaginatedQuery<NotificationItem>(
    ["notifications", "professional"],
    (page) => notificationsApi.list(page),
    { enabled: Boolean(token) },
  );
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount, {
    enabled: Boolean(token),
  });

  const open = (item: NotificationItem) => {
    if (!item.isRead) {
      void notificationsApi
        .markRead(item.id)
        .then(() => queryClient.invalidateQueries({ queryKey: ["notifications"] }))
        .catch(() => undefined);
    }
    const destination = professionalNotificationDestination(item);
    if (!destination) return;
    router.push({
      pathname: String(routeFor(destination.screen)),
      params: destination.params,
    });
  };

  const today = notifications.items.filter((item) => notificationGroupLabel(item.createdAt) === "HOJE");
  const earlier = notifications.items.filter(
    (item) => notificationGroupLabel(item.createdAt) === "ANTERIORES",
  );

  return (
    <DesignScreen tabBar={<NotificationTabBar active="P20" />}>
      <AppBar title="Notificações" back onBack={() => router.push(routeFor("P20"))} />
      <Page>
        <Title>Fica a par.</Title>
        {unread.data !== undefined ? (
          <Text className="mt-2 text-[14px] font-medium text-primary">{unreadCountLabel(unread.data)}</Text>
        ) : null}

        {!token ? <Banner className="mt-4">Inicia sessão para consultar as tuas notificações.</Banner> : null}
        {notifications.isLoading ? <ActivityIndicator className="mt-5" /> : null}
        <ErrorMessage
          message={
            notifications.error
              ? errorMessage(notifications.error, "Não foi possível carregar as notificações.")
              : null
          }
          onRetry={() => void notifications.refetch()}
        />
        {token && !notifications.isLoading && !notifications.error && notifications.items.length === 0 ? (
          <Banner className="mt-4">
            Ainda não tens notificações. Reservas, propostas e verificação aparecem aqui.
          </Banner>
        ) : null}

        {today.length > 0 ? (
          <>
            <Eyebrow className="mt-5">HOJE</Eyebrow>
            <View className="mt-2">
              {today.map((item) => (
                <NotificationRow item={item} key={item.id} onOpen={open} />
              ))}
            </View>
          </>
        ) : null}

        {earlier.length > 0 ? (
          <>
            <Eyebrow className="mt-3">ANTERIORES</Eyebrow>
            <View className="mt-2">
              {earlier.map((item) => (
                <NotificationRow item={item} key={item.id} onOpen={open} />
              ))}
            </View>
          </>
        ) : null}

        {notifications.hasMore ? (
          <SecondaryButton
            label={notifications.isFetchingNextPage ? "A carregar…" : "Carregar mais"}
            className="mt-1"
            disabled={notifications.isFetchingNextPage}
            onPress={notifications.loadMore}
          />
        ) : null}
      </Page>
    </DesignScreen>
  );
}
