import { useLocalSearchParams, router } from "expo-router";
import { Image, ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  BackLink,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Loading,
  Money,
  Rating,
  Screen,
} from "../../src/components/ui";
import { api } from "../../src/lib/api";
import type { Provider } from "../../src/lib/types";

export default function ProviderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const provider = useQuery({
    queryKey: ["provider", id],
    queryFn: () => api<Provider>(`/providers/${id}`, { auth: false }),
    enabled: Boolean(id),
  });

  if (provider.isLoading) return <Screen><Loading /></Screen>;
  if (provider.isError || !provider.data) {
    return <Screen><BackLink /><ErrorState message="Não foi possível carregar este perfil." retry={() => void provider.refetch()} /></Screen>;
  }

  const item = provider.data;

  return (
    <Screen>
      <BackLink />
      {item.photoUrl ? (
        <Image source={{ uri: item.photoUrl }} className="h-56 w-full" resizeMode="cover" />
      ) : (
        <View className="h-40 items-center justify-center bg-primary-light">
          <Text className="text-[60px]">✂</Text>
        </View>
      )}

      <View className="px-6 pt-5">
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 text-[26px] font-bold text-ink" numberOfLines={2}>{item.displayName}</Text>
          {item.isVerified ? <Badge label="verificado" tone="success" /> : null}
        </View>
        <Text className="mt-1 text-[14px] text-muted">{item.neighborhood}, {item.city}</Text>
        <View className="mt-2">
          <Rating rating={item.rating} count={item.reviewCount} />
        </View>
        {item.bio ? <Text className="mt-4 text-[15px] leading-6 text-ink">{item.bio}</Text> : null}

        <View className="mt-4 flex-row flex-wrap gap-2">
          {(item.categories ?? []).map((entry) => (
            <Badge key={entry.category.id} label={entry.category.name} />
          ))}
        </View>

        <Button
          label="Pedir um orçamento"
          variant="outline"
          className="mt-5"
          onPress={() => router.push(`/requests/new?categoryId=${item.categories?.[0]?.category.id ?? ""}&providerId=${item.id}`)}
        />
      </View>

      <View className="px-6 pt-8">
        <Text className="mb-3 text-[19px] font-bold text-ink">Serviços</Text>
        {(item.services ?? []).length === 0 ? (
          <EmptyState title="Sem serviços publicados" message="Este profissional ainda não publicou serviços." />
        ) : null}
        {(item.services ?? []).map((service) => (
          <Card key={service.id} onPress={() => router.push(`/services/${service.id}`)}>
            <View className="flex-row justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[16px] font-bold text-ink">{service.name}</Text>
                <Text className="mt-1 text-[13px] text-muted" numberOfLines={2}>{service.description}</Text>
                <Text className="mt-2 text-[12px] text-muted">{service.durationMinutes} min</Text>
              </View>
              <Money amountKz={service.priceKz} />
            </View>
          </Card>
        ))}
      </View>

      {(item.portfolio ?? []).length > 0 ? (
        <View className="px-6 pt-6">
          <Text className="mb-3 text-[19px] font-bold text-ink">Portefólio</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(item.portfolio ?? []).map((photo) => (
              <View key={photo.id} className="mr-3 w-[180px]">
                <Image source={{ uri: photo.imageUrl }} className="h-36 w-[180px] rounded-card" resizeMode="cover" />
                <Text className="mt-2 text-[12px] text-muted" numberOfLines={2}>{photo.caption}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View className="px-6 pt-8">
        <Text className="mb-3 text-[19px] font-bold text-ink">Avaliações</Text>
        {(item.reviews ?? []).length === 0 ? (
          <EmptyState title="Ainda sem avaliações" message="As avaliações aparecem após serviços concluídos." />
        ) : null}
        {(item.reviews ?? []).map((review) => (
          <Card key={review.id}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] font-semibold text-ink">{review.customer.fullName}</Text>
              <Text className="text-[14px] text-gold">{"★".repeat(review.rating)}</Text>
            </View>
            <Text className="mt-2 text-[14px] leading-5 text-muted">{review.comment}</Text>
          </Card>
        ))}
      </View>
      <Divider />
    </Screen>
  );
}
