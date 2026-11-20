import { Pressable, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, EmptyState, ErrorState, Loading, Screen } from "../../src/components/ui";
import { api } from "../../src/lib/api";
import type { Notification } from "../../src/lib/types";

export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<Notification[]>("/notifications"),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api<unknown>(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["unread-count"] });
    },
  });

  return (
    <Screen>
      <View className="px-6 pt-5">
        <Text className="text-[28px] font-bold text-ink">Avisos</Text>
        <Text className="mt-1 text-[15px] text-muted">Reservas, pagamentos e propostas.</Text>
      </View>
      <View className="px-6 pt-6">
        {notifications.isLoading ? (
          <Loading />
        ) : notifications.isError ? (
          <ErrorState message="Não foi possível carregar os avisos." retry={() => void notifications.refetch()} />
        ) : (notifications.data ?? []).length === 0 ? (
          <EmptyState title="Sem avisos" message="Novas actualizações aparecem aqui." />
        ) : null}

        {(notifications.data ?? []).map((item) => (
          <Pressable key={item.id} onPress={() => !item.isRead && markRead.mutate(item.id)}>
            <Card className={item.isRead ? "opacity-70" : ""}>
              <View className="flex-row items-start justify-between">
                <Text className="flex-1 pr-3 text-[16px] font-bold text-ink">{item.title}</Text>
                {!item.isRead ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
              </View>
              <Text className="mt-1 text-[14px] leading-5 text-muted">{item.body}</Text>
              <Text className="mt-2 text-[12px] text-muted">{item.createdAt.slice(0, 16).replace("T", " ")}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
