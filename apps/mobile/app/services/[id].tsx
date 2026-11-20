import { useLocalSearchParams, router } from "expo-router";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { BackLink, Badge, Button, Card, Divider, ErrorState, Loading, Money, Screen } from "../../src/components/ui";
import { api } from "../../src/lib/api";
import type { Service } from "../../src/lib/types";

const modalityLabels: Record<string, string> = {
  salon: "No salão",
  home: "Ao domicílio",
  agreed: "Local combinado",
};

export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const service = useQuery({
    queryKey: ["service", id],
    queryFn: () => api<Service>(`/services/${id}`, { auth: false }),
    enabled: Boolean(id),
  });

  if (service.isLoading) return <Screen><Loading /></Screen>;
  if (service.isError || !service.data) {
    return <Screen><BackLink /><ErrorState message="Não foi possível carregar este serviço." retry={() => void service.refetch()} /></Screen>;
  }

  const item = service.data;

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-3">
        <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-gold">
          {item.category?.name ?? "Serviço"}
        </Text>
        <Text className="mt-1 text-[28px] font-bold leading-9 text-ink">{item.name}</Text>
        <Text className="mt-2 text-[14px] text-muted">
          {item.provider?.displayName ?? "Estabelecimento"} · {item.durationMinutes} min
        </Text>
        <Money amountKz={item.priceKz} className="mt-3 text-[26px]" />

        <Text className="mt-6 text-[15px] leading-6 text-ink">{item.description}</Text>

        <Text className="mt-6 mb-2 text-[16px] font-bold text-ink">Modalidades</Text>
        <View className="flex-row flex-wrap gap-2">
          {item.modalities.map((modality) => (
            <Badge key={modality} label={modalityLabels[modality] ?? modality} />
          ))}
        </View>

        {item.addons.length > 0 ? (
          <View className="mt-7">
            <Text className="mb-2 text-[16px] font-bold text-ink">Extras disponíveis</Text>
            {item.addons.map((addon) => (
              <Card key={addon.id}>
                <View className="flex-row justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-[15px] font-semibold text-ink">{addon.name}</Text>
                    <Text className="text-[12px] text-muted">+{addon.durationMinutes} min</Text>
                  </View>
                  <Money amountKz={addon.priceKz} />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        {item.travelFeeKz > 0 ? (
          <Text className="mt-3 text-[14px] text-muted">
            Deslocação: {item.travelFeeKz.toLocaleString("pt-AO")} Kz (modalidade ao domicílio ou local combinado)
          </Text>
        ) : null}

        <Divider />
        <Button label="Escolher data e horário" className="mt-2" onPress={() => router.push(`/book/${item.id}`)} />
        {item.provider?.id ? (
          <Button
            label="Ver perfil do profissional"
            variant="outline"
            className="mt-3"
            onPress={() => router.push(`/providers/${item.provider!.id}`)}
          />
        ) : null}
      </View>
    </Screen>
  );
}
