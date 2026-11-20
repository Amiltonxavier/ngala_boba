import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Badge, Card, EmptyState, ErrorState, Loading, Money, Rating, Screen } from "../../src/components/ui";
import { api, queryString } from "../../src/lib/api";
import type { Category, Provider, Service } from "../../src/lib/types";

const modalities = [
  { value: undefined, label: "Todos" },
  { value: "salon", label: "No salão" },
  { value: "home", label: "Ao domicílio" },
  { value: "agreed", label: "Local combinado" },
] as const;

export default function DiscoverScreen() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [modality, setModality] = useState<string | undefined>();

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/categories", { auth: false }),
  });

  const services = useQuery({
    queryKey: ["services", search, categoryId, modality],
    queryFn: () =>
      api<Service[]>(
        `/services${queryString({ q: search || undefined, categoryId, modality })}`,
        { auth: false },
      ),
  });

  const providers = useQuery({
    queryKey: ["providers", search, categoryId, modality],
    queryFn: () =>
      api<Provider[]>(
        `/providers${queryString({ q: search || undefined, categoryId, modality })}`,
        { auth: false },
      ),
  });

  const failure = services.error ?? providers.error ?? categories.error;
  const retry = () => {
    void services.refetch();
    void providers.refetch();
    void categories.refetch();
  };

  return (
    <Screen>
      <View className="px-6 pt-5">
        <Text className="text-[13px] font-semibold uppercase tracking-[2px] text-gold">ngala boba</Text>
        <Text className="mt-1 text-[28px] font-bold text-ink">Descobre</Text>
        <Text className="mt-1 text-[15px] text-muted">Profissionais de confiança perto de ti.</Text>

        <View className="mt-5 flex-row items-center rounded-2xl border border-line bg-white px-4">
          <Text className="mr-2 text-[18px] text-muted">⌕</Text>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => setSearch(input.trim())}
            placeholder="Pesquisar serviço ou profissional"
            returnKeyType="search"
            className="h-12 flex-1 text-[15px] text-ink"
          />
          {input ? (
            <Pressable
              onPress={() => {
                setInput("");
                setSearch("");
              }}
            >
              <Text className="text-[16px] text-muted">✕</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-5 px-6">
        {modalities.map((item) => (
          <Pressable
            key={item.label}
            onPress={() => setModality(item.value)}
            className={`mr-2 rounded-full border px-4 py-2 ${modality === item.value ? "border-primary bg-primary" : "border-line bg-white"}`}
          >
            <Text className={`text-[13px] font-semibold ${modality === item.value ? "text-white" : "text-muted"}`}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="mt-6 px-6">
        <Text className="mb-3 text-[18px] font-bold text-ink">Categorias</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6">
        <Pressable
          onPress={() => setCategoryId(undefined)}
          className={`mr-3 w-[96px] items-center rounded-card border p-3 ${!categoryId ? "border-primary bg-primary-light" : "border-line bg-white"}`}
        >
          <Text className="text-[24px]">✦</Text>
          <Text className="mt-2 text-center text-[12px] font-semibold text-ink">Todas</Text>
        </Pressable>
        {(categories.data ?? []).map((category) => (
          <Pressable
            key={category.id}
            onPress={() => setCategoryId(category.id)}
            className={`mr-3 w-[96px] items-center rounded-card border p-3 ${categoryId === category.id ? "border-primary bg-primary-light" : "border-line bg-white"}`}
          >
            <Text className="text-[24px]">{category.icon ?? "•"}</Text>
            <Text className="mt-2 text-center text-[12px] font-semibold text-ink" numberOfLines={2}>
              {category.name}
            </Text>
            <Text className="mt-1 text-[11px] text-muted">{category._count?.services ?? 0} serviços</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="mt-8 px-6">
        <Text className="mb-3 text-[18px] font-bold text-ink">Serviços</Text>
      </View>
      <View className="px-6">
        {services.isLoading || providers.isLoading ? (
          <Loading />
        ) : failure ? (
          <ErrorState message="Não foi possível carregar o catálogo." retry={retry} />
        ) : (services.data ?? []).length === 0 && (providers.data ?? []).length === 0 ? (
          <EmptyState
            title="Sem resultados"
            message="Experimenta outra pesquisa ou remove os filtros."
            action={{
              label: "Limpar filtros",
              onPress: () => {
                setInput("");
                setSearch("");
                setCategoryId(undefined);
                setModality(undefined);
              },
            }}
          />
        ) : null}

        {(services.data ?? []).map((service) => (
          <Card key={service.id} onPress={() => router.push(`/services/${service.id}`)}>
            <View className="flex-row justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[16px] font-bold text-ink" numberOfLines={2}>
                  {service.name}
                </Text>
                <Text className="mt-1 text-[13px] text-muted" numberOfLines={1}>
                  {service.provider?.displayName ?? "Estabelecimento"} · {service.category?.name}
                </Text>
                <View className="mt-2 flex-row items-center gap-2">
                  <Badge label={service.modalities[0] ?? "serviço"} />
                  <Text className="text-[12px] text-muted">{service.durationMinutes} min</Text>
                </View>
              </View>
              <Money amountKz={service.priceKz} className="text-[17px]" />
            </View>
          </Card>
        ))}

        {(providers.data ?? []).length > 0 ? (
          <Text className="mb-3 mt-5 text-[18px] font-bold text-ink">Profissionais</Text>
        ) : null}
        {(providers.data ?? []).map((provider) => (
          <Card key={provider.id} onPress={() => router.push(`/providers/${provider.id}`)}>
            <View className="flex-row items-center">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-primary-light">
                <Text className="text-[20px]">✂</Text>
              </View>
              <View className="ml-3 flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="text-[16px] font-bold text-ink" numberOfLines={1}>
                    {provider.displayName}
                  </Text>
                  {provider.isVerified ? <Text className="text-[13px] text-success">✓</Text> : null}
                </View>
                <Text className="text-[13px] text-muted" numberOfLines={1}>
                  {provider.neighborhood}, {provider.city}
                </Text>
                <Rating rating={provider.rating} count={provider.reviewCount ?? 0} />
              </View>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-canvas">
                <Text className="text-primary">›</Text>
              </View>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
