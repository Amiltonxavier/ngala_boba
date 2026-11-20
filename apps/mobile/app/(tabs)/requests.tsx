import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Card, EmptyState, ErrorState, Loading, Screen } from "../../src/components/ui";
import { api } from "../../src/lib/api";
import { longDate } from "../../src/lib/date";
import { useAuth } from "../../src/lib/auth-store";
import type { ServiceRequest } from "../../src/lib/types";

interface MatchCandidate {
  id: string;
  score: number;
  request: ServiceRequest;
}

export default function RequestsScreen() {
  const role = useAuth((state) => state.user?.role);
  const isProvider = role === "provider" || role === "organization_admin";
  const [tab, setTab] = useState<"mine" | "inbox">(isProvider ? "inbox" : "mine");

  const mine = useQuery({
    queryKey: ["requests", "mine"],
    queryFn: () => api<ServiceRequest[]>("/requests"),
    enabled: tab === "mine",
  });

  const inbox = useQuery({
    queryKey: ["requests", "inbox"],
    queryFn: () => api<MatchCandidate[]>("/requests/inbox"),
    enabled: tab === "inbox" && isProvider,
  });

  const active = tab === "mine" ? mine : inbox;
  const items = tab === "mine" ? (mine.data ?? []) : (inbox.data ?? []).map((candidate) => candidate.request);
  const failure = active.error;

  return (
    <Screen>
      <View className="px-6 pt-5">
        <Text className="text-[28px] font-bold text-ink">Pedidos</Text>
        <Text className="mt-1 text-[15px] text-muted">
          {isProvider ? "Pedidos próximos de ti e as tuas propostas." : "Publica um pedido e compara propostas."}
        </Text>
      </View>

      {isProvider ? (
        <View className="mx-6 mt-5 flex-row rounded-2xl bg-white p-1">
          <Pressable
            onPress={() => setTab("inbox")}
            className={`flex-1 rounded-xl py-2 ${tab === "inbox" ? "bg-primary" : ""}`}
          >
            <Text className={`text-center text-[14px] font-semibold ${tab === "inbox" ? "text-white" : "text-muted"}`}>
              Disponíveis
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("mine")}
            className={`flex-1 rounded-xl py-2 ${tab === "mine" ? "bg-primary" : ""}`}
          >
            <Text className={`text-center text-[14px] font-semibold ${tab === "mine" ? "text-white" : "text-muted"}`}>
              Os meus
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View className="px-6 pt-6">
        {!isProvider ? (
          <Button label="Publicar um pedido" className="mb-5" onPress={() => router.push("/requests/new")} />
        ) : null}

        {active.isLoading ? (
          <Loading />
        ) : failure ? (
          <ErrorState message="Não foi possível carregar os pedidos." retry={() => void active.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            title={tab === "mine" ? "Ainda sem pedidos" : "Sem pedidos por perto"}
            message={tab === "mine"
              ? "Publica o teu primeiro pedido para receber propostas."
              : "Novos pedidos na tua área aparecem aqui."}
            action={!isProvider ? { label: "Publicar pedido", onPress: () => router.push("/requests/new") } : undefined}
          />
        ) : null}

        {items.map((item) => (
          <Card key={item.id} onPress={() => router.push(`/requests/${item.id}`)}>
            <View className="flex-row justify-between">
              <Text className="flex-1 pr-3 text-[16px] font-bold text-ink" numberOfLines={2}>{item.title}</Text>
              <Badge label={item.status} />
            </View>
            <Text className="mt-1 text-[13px] text-muted">{item.category?.name ?? "Serviço"} · {longDate(item.desiredDate)}</Text>
            <Text className="mt-1 text-[13px] text-muted" numberOfLines={2}>{item.description}</Text>
            <Text className="mt-2 text-[13px] font-semibold text-primary">
              {(item.proposalCount ?? 0)} proposta{(item.proposalCount ?? 0) === 1 ? "" : "s"}
            </Text>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
