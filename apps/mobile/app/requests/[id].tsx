import { useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BackLink, Badge, Button, Card, Divider, EmptyState, ErrorState, Field, Loading, Money, Rating, Screen,
} from "../../src/components/ui";
import { api, ApiError } from "../../src/lib/api";
import { isoDate, addDays, longDate } from "../../src/lib/date";
import { useAuth } from "../../src/lib/auth-store";
import type { Proposal, ServiceRequest } from "../../src/lib/types";

export default function RequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const role = useAuth((state) => state.user?.role);
  const isProvider = role === "provider" || role === "organization_admin";
  const isCustomer = role === "customer";
  const [priceKz, setPriceKz] = useState("");
  const [travelKz, setTravelKz] = useState("0");
  const [message, setMessage] = useState("");
  const [validUntil, setValidUntil] = useState(isoDate(addDays(3)));
  const [error, setError] = useState<string | null>(null);

  const request = useQuery({
    queryKey: ["request", id],
    queryFn: () => api<ServiceRequest>(`/requests/${id}`),
    enabled: Boolean(id),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["request", id] });
    void queryClient.invalidateQueries({ queryKey: ["requests"] });
  };

  const propose = useMutation({
    mutationFn: () =>
      api<Proposal>(`/requests/${id}/proposals`, {
        method: "POST",
        body: {
          priceKz: Number(priceKz),
          travelKz: Number(travelKz || 0),
          message,
          validUntil: `${validUntil}T23:59:00Z`,
        },
      }),
    onSuccess: () => {
      setMessage("");
      setError(null);
      invalidate();
    },
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível enviar a proposta."),
  });

  const decide = useMutation({
    mutationFn: ({ proposalId, accept }: { proposalId: string; accept: boolean }) =>
      api<unknown>(`/proposals/${proposalId}/${accept ? "accept" : "reject"}`, { method: "POST" }),
    onSuccess: invalidate,
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível actualizar a proposta."),
  });

  if (request.isLoading) return <Screen><Loading /></Screen>;
  if (request.isError || !request.data) {
    return <Screen><BackLink /><ErrorState message="Não foi possível carregar o pedido." retry={() => void request.refetch()} /></Screen>;
  }

  const item = request.data;

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-2">
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 text-[26px] font-bold text-ink">{item.title}</Text>
          <Badge label={item.status} />
        </View>
        <Text className="mt-2 text-[14px] text-muted">{item.category?.name ?? "Serviço"} · {longDate(item.desiredDate)}</Text>
        <Text className="mt-1 text-[14px] text-muted">{item.neighborhood}, {item.city}</Text>
        <Text className="mt-4 text-[15px] leading-6 text-ink">{item.description}</Text>
        <Divider />

        <Text className="mb-3 text-[18px] font-bold text-ink">Propostas ({item.proposalCount ?? item.proposals?.length ?? 0})</Text>
        {!item.proposals || item.proposals.length === 0 ? (
          <EmptyState title="Sem propostas" message="Aguardamos propostas dos profissionais elegíveis." />
        ) : null}
        {(item.proposals ?? []).map((proposal) => (
          <Card key={proposal.id}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-[16px] font-bold text-ink">{proposal.provider.displayName}</Text>
                <Rating rating={proposal.provider.reviews.length
                  ? proposal.provider.reviews.reduce((sum, review) => sum + review.rating, 0) / proposal.provider.reviews.length
                  : null} />
              </View>
              <Money amountKz={proposal.priceKz} className="text-[18px]" />
            </View>
            <Text className="mt-2 text-[14px] leading-5 text-ink">{proposal.message}</Text>
            <Text className="mt-1 text-[13px] text-muted">Deslocação: {proposal.travelKz} Kz</Text>
            <Badge label={proposal.status} tone={proposal.status === "accepted" ? "success" : "neutral"} />
            {proposal.status === "pending" && item.status === "open" && isCustomer ? (
              <View className="mt-3 flex-row gap-2">
                <View className="flex-1">
                  <Button label="Aceitar" onPress={() => decide.mutate({ proposalId: proposal.id, accept: true })} />
                </View>
                <View className="flex-1">
                  <Button label="Recusar" variant="outline" onPress={() => decide.mutate({ proposalId: proposal.id, accept: false })} />
                </View>
              </View>
            ) : null}
          </Card>
        ))}

        {isProvider ? (
          <>
            <Divider />
            <Text className="mb-3 text-[17px] font-bold text-ink">Enviar proposta</Text>
            <Field label="Preço do serviço (Kz)" value={priceKz} onChangeText={(v) => setPriceKz(v.replace(/\D/g, ""))} keyboardType="number-pad" />
            <Field label="Deslocação (Kz)" value={travelKz} onChangeText={(v) => setTravelKz(v.replace(/\D/g, ""))} keyboardType="number-pad" />
            <Field label="Validade (AAAA-MM-DD)" value={validUntil} onChangeText={setValidUntil} />
            <Field label="Mensagem" value={message} onChangeText={setMessage} multiline placeholder="Descreve a tua proposta..." />
            {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
            <Button
              label="Enviar proposta"
              disabled={Number(priceKz) < 100 || message.trim().length < 5}
              loading={propose.isPending}
              onPress={() => propose.mutate()}
            />
          </>
        ) : null}
        {error && !isProvider ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
        <Button label="Voltar aos pedidos" variant="ghost" className="mt-2" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
