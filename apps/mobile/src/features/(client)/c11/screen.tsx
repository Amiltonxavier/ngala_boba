import { useState } from "react";
import { ActivityIndicator, Image, Linking, Platform, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { photoProfessionalImage } from "../../../shared/constants/design/icons";
import { providersApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { ShareButton } from "../../../shared/components/ShareButton";
import { useSessionStore } from "../../../store/sessionStore";
import { smsUrl, telUrl, whatsappContactUrl } from "../../../shared/utils/contact";
import { showAlert } from "../../../shared/utils/alert";

export default function ClientAnaManuel() {
  const [imageFailed, setImageFailed] = useState(false);
  const { providerId } = useLocalSearchParams<{ providerId?: string }>();
  const currentUserId = useSessionStore((state) => state.user?.id);
  const provider = useApiQuery(["providers", providerId], () => providersApi.get(providerId!), { enabled: Boolean(providerId) });
  const profile = provider.data;
  const isOwner = Boolean(profile?.userId && currentUserId === profile.userId);
  const contactPhone = profile?.contactPhone;

  const openContact = async (channel: "call" | "whatsapp" | "sms", url: string) => {
    if (!profile) return;
    // The reveal is best-effort audit; it must not block the contact action.
    void providersApi.revealContact(profile.id, channel).catch(() => undefined);
    try {
      await Linking.openURL(url);
    } catch {
      showAlert("Não foi possível abrir", "Copia o número e tenta a partir da app correspondente.");
    }
  };

  const contactMessage = `Olá, vi o teu perfil na Ngala boba${profile ? ` (${profile.displayName})` : ""}.`;
  return <DesignScreen>
    <AppBar title={profile?.displayName ?? "Perfil profissional"} back />
    <Page>
      {profile?.photoUrl && !imageFailed ? <Image source={{ uri: profile.photoUrl }} onError={() => setImageFailed(true)} className="h-[220px] w-full rounded-[18px]" resizeMode="cover" /> : <Image source={photoProfessionalImage} className="h-[220px] w-full rounded-[18px]" resizeMode="cover" />}
      {provider.isLoading ? <ActivityIndicator className="mt-4" /> : null}
      <ErrorMessage message={provider.error instanceof Error ? provider.error.message : null} onRetry={() => void provider.refetch()} />
      {!providerId ? <Banner className="mt-4">Abre este perfil a partir dos resultados da pesquisa.</Banner> : null}
      {profile ? <>
        <Title className="mt-4">{profile.displayName}</Title>
        <Text className="mt-3 text-[15px] text-muted">{profile.categories.map((item) => item.category.name).join(" · ")} · {profile.neighborhood}, {profile.city}</Text>
        <Text className="mt-4 text-[13px] font-bold text-primary">{profile.isVerified ? "✓ Identidade verificada" : "Identidade por verificar"}{profile.rating !== null ? `    ★ ${profile.rating.toLocaleString("pt-AO")} (${profile.reviewCount})` : "    Sem avaliações ainda"}</Text>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">{profile.bio}</Text>
        {contactPhone ? (
          <View className="mt-5 gap-2">
            <Text className="text-[17px] font-bold text-ink">Contactar</Text>
            <SecondaryButton
              label="Ligar"
              onPress={() => void openContact("call", telUrl(contactPhone))}
            />
            <SecondaryButton
              label="WhatsApp"
              onPress={() => void openContact("whatsapp", whatsappContactUrl(contactPhone, contactMessage))}
            />
            <SecondaryButton
              label="Mensagem"
              onPress={() =>
                void openContact(
                  "sms",
                  smsUrl(contactPhone, contactMessage, Platform.OS === "ios" ? "ios" : "android"),
                )
              }
            />
          </View>
        ) : null}
        {profile.portfolio.length ? (
          <View className="mt-5">
            <Text className="text-[17px] font-bold text-ink">Portefólio</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 12 }}>
              {profile.portfolio.map((item) => (
                <View key={item.id} className="w-[160px]">
                  <Image source={{ uri: item.imageUrl }} className="h-[160px] w-[160px] rounded-[16px]" resizeMode="cover" />
                  {item.caption ? (
                    <Text className="mt-2 text-[12px] leading-[16px] text-muted" numberOfLines={2}>
                      {item.caption}
                    </Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </View>
        ) : (
          <Banner className="mt-4">Este profissional ainda não publicou portefólio.</Banner>
        )}
        <View className="mt-5 gap-3">
          {profile.services.map((service) => <Card key={service.id} onPress={() => router.push({ pathname: String(routeFor("C14")), params: { serviceId: service.id, providerId: profile.id } })}>
            {service.photos[0] ? (
              <Image source={{ uri: service.photos[0] }} className="mb-3 h-[140px] w-full rounded-[12px]" resizeMode="cover" />
            ) : null}
            <Text className="text-[17px] font-bold text-ink">{service.name}</Text>
            <Text className="mt-1 text-[13px] text-muted">{service.durationMinutes} min · {service.modalities.join(" · ")}</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">{service.priceKz.toLocaleString("pt-AO")} Kz</Text>
          </Card>)}
          {!profile.services.length ? <Banner>Este profissional ainda não publicou serviços activos.</Banner> : null}
        </View>
        <SecondaryButton label="Ver avaliações" className="mt-2" onPress={() => router.push({ pathname: String(routeFor("C13")), params: { providerId: profile.id } })} />
        <ShareButton
          kind="provider"
          targetId={profile.id}
          title={profile.displayName}
          canManage={isOwner}
          className="mt-2"
        />
      </> : null}
    </Page>
  </DesignScreen>;
}
