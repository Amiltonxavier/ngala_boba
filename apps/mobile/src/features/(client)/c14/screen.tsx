import { ActivityIndicator, Image, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { photoServiceImage } from "../../../shared/constants/design/icons";
import { catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientDetalhesServico() {
  const { serviceId, providerId } = useLocalSearchParams<{ serviceId?: string; providerId?: string }>();
  const service = useApiQuery(["services", serviceId], () => catalogApi.service(serviceId!), { enabled: Boolean(serviceId) });
  const item = service.data;
  return <DesignScreen>
    <AppBar title="Detalhes do serviço" back onBack={() => router.back()} />
    <Page>
      {item?.photos.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12 }}
        >
          {item.photos.map((photo) => (
            <Image
              key={photo}
              source={{ uri: photo }}
              className="h-[200px] w-[280px] rounded-[18px]"
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      ) : (
        <Image source={photoServiceImage} className="h-[200px] w-full rounded-[18px]" resizeMode="cover" />
      )}
      {service.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={service.error instanceof Error ? service.error.message : null} onRetry={() => void service.refetch()} />
      {!item ? <Banner className="mt-4">Não foi possível carregar os detalhes deste serviço.</Banner> : <>
        <Title className="mt-5">{item.name}</Title>
        <Text className="mt-3 text-[15px] text-muted">Com {item.provider.displayName}</Text>
        <Text className="mt-4 text-[28px] font-bold text-primary">{item.priceKz.toLocaleString("pt-AO")} Kz</Text>
        <Banner className="mt-4">{item.durationMinutes} min · {item.modalities.join(" · ")}{item.addons.length ? ` · ${item.addons.length} extras disponíveis` : ""}</Banner>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">{item.description}</Text>
        <Banner className="mt-4">Atendimento no estabelecimento do profissional. Não é necessário pagamento na aplicação.</Banner>
        <PrimaryButton label="Escolher data e horário" className="mt-5" disabled={!serviceId || !providerId} onPress={() => router.push({ pathname: String(routeFor("C15")), params: { serviceId, providerId } })} />
      </>}
    </Page>
  </DesignScreen>;
}
