import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { ActivityIndicator } from "react-native";
import {
  AppBar,
  DesignScreen,
  Icon,
  Page,
  PersonRow,
  RowLink,
  SectionTitle,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { useLocationStore } from "../store/locationStore";

export default function ClientNgalaBoba() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const city = useLocationStore((state) => state.city);
  const neighborhood = useLocationStore((state) => state.neighborhood);
  return (
    <DesignScreen tabBar={<TabBar active="C07" />}>
      <AppBar
        title="ngala boba"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notificações"
            onPress={() => router.push(routeFor("C28"))}
            className="h-11 w-11 items-center justify-center"
          >
            <Icon name="bell" tint="#255C4D" />
          </Pressable>
        }
      />
      <Page>
        <Text className="text-[16px] font-bold text-primary">{neighborhood ? `${neighborhood}, ${city}` : city}</Text>
        <Title className="mt-5">Um tempo para ti.</Title>
        <Text className="mt-2 text-[15px] text-muted">Quem vai cuidar de ti hoje?</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(routeFor("C08"))}
          className="mt-5 flex-row items-center rounded-[14px] bg-surface p-4"
        >
          <View className="flex-1">
            <Text className="text-[16px] font-semibold text-ink">Pesquisar um serviço</Text>
            <Text className="mt-1 text-[13px] text-muted">Tranças, unhas, massagem…</Text>
          </View>
          <Text className="text-[24px] text-muted">›</Text>
        </Pressable>

        <View className="mt-5 rounded-[20px] bg-primary p-5">
          <Text className="text-[25px] font-bold leading-[35px] text-surface">
            O teu cuidado,{"\n"}à tua maneira.
          </Text>
          <Text className="mt-2 text-[13px] text-surface">
            Profissionais verificados. Sem complicações.
          </Text>
        </View>

        <View className="mt-5">
          {categories.isLoading ? <ActivityIndicator /> : null}
          <ErrorMessage message={categories.error instanceof Error ? categories.error.message : null} />
          {categories.data?.length ? <Segmented items={categories.data.map((category) => category.name)} active={categories.data[0].name} /> : null}
        </View>

        <SectionTitle className="mt-6">Perto de ti</SectionTitle>
        <View className="mt-4">
          <PersonRow
            name="Ana Manuel"
            meta="Cabeleireira · Talatona"
            rating="★ 4,9 (128) · Verificada"
            note="Desde 8.000 Kz"
            onPress={() => router.push(routeFor("C11"))}
          />
        </View>

        <RowLink
          title="Não encontras o que procuras?"
          subtitle="Publica um pedido e recebe propostas"
          onPress={() => router.push(routeFor("C19"))}
        />
      </Page>
    </DesignScreen>
  );
}
