import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { AppBar, Banner, Body, Card, DesignScreen, Eyebrow, Page, PrimaryButton, SecondaryButton, Segmented, Title } from "../../../shared/components/design";
import { requestsApi } from "../../../services";
import { ErrorMessage } from "../../../shared/ui";
import { SERVICE_MODE_OPTIONS, serviceModeLabel, serviceModeShortLabel } from "../../../shared/utils/serviceMode";
import { isRequestDraftComplete, useRequestDraftStore } from "../requests/store/requestDraftStore";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReverEPublicar() {
  const draft = useRequestDraftStore();
  const hasDraft = isRequestDraftComplete(draft);
  const token = useSessionStore((state) => state.accessToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    if (!token) { setError("Inicia sessão para publicar o teu pedido."); return; }
    setLoading(true); setError(null);
    try {
      await requestsApi.create({
        categoryId: draft.categoryId,
        title: draft.title.trim(),
        description: draft.description.trim(),
        modality: draft.modality,
        serviceMode: draft.serviceMode,
        desiredDate: draft.desiredDate,
        city: draft.city.trim(),
        neighborhood: draft.neighborhood.trim(),
        ...(draft.images.length ? { imageUrls: draft.images } : {}),
      });
      draft.reset();
      router.replace(routeFor("C22"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível publicar o pedido.");
    } finally { setLoading(false); }
  };

  if (!hasDraft) {
    return <DesignScreen>
      <AppBar title="Rever e publicar" back onBack={() => router.replace(routeFor("C19"))} />
      <Page>
        <Eyebrow>PEDIDO DE PROPOSTAS</Eyebrow>
        <Title className="mt-4">Ainda não tens um pedido.</Title>
        <Body className="mt-3 text-muted">
          Começa pelo passo 1 para escolher a categoria, descrever o serviço e indicar onde e quando precisas.
        </Body>
        <PrimaryButton label="Criar pedido" className="mt-5" onPress={() => router.replace(routeFor("C19"))} />
        <SecondaryButton label="Ver os meus pedidos" className="mt-3" onPress={() => router.replace(routeFor("C22"))} />
      </Page>
    </DesignScreen>;
  }

  return <DesignScreen>
    <AppBar title="Rever e publicar" back onBack={() => router.push(routeFor("C20"))} />
    <Page>
      <Eyebrow>PEDIDO DE PROPOSTAS · 3 DE 3</Eyebrow>
      <Title className="mt-4">Pronto para publicar?</Title>
      <View className="mt-5">
        <Card>
          <Text className="text-[17px] font-bold text-ink">{draft.title || "Sem título"}</Text>
          <Text className="mt-2 text-[13px] text-muted">{draft.categoryName} · {draft.city}, {draft.neighborhood} · {draft.desiredDate}</Text>
          <Text className="mt-3 text-[15px] leading-[21px] text-ink">{draft.description}</Text>
          <Text className="mt-2 text-[13px] font-medium text-primary">{serviceModeLabel(draft.serviceMode)}</Text>
        </Card>
        <View className="mt-4">
          <Text className="mb-2 text-[13px] font-medium text-ink">Onde precisas do serviço?</Text>
          <Segmented
            items={SERVICE_MODE_OPTIONS.map((option) => serviceModeShortLabel(option.value))}
            active={serviceModeShortLabel(draft.serviceMode)}
            onChange={(item) =>
              draft.update({
                serviceMode:
                  SERVICE_MODE_OPTIONS.find((option) => serviceModeShortLabel(option.value) === item)?.value ??
                  "ESTABLISHMENT",
              })
            }
          />
        </View>
        {draft.images.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {draft.images.map((url) => (
              <Image key={url} source={{ uri: url }} style={{ width: 120, height: 120, borderRadius: 14 }} contentFit="cover" />
            ))}
          </ScrollView>
        ) : null}
      </View>
      <Banner className="mt-3">Os profissionais vêem a zona e os detalhes do serviço. A aplicação não pede a tua morada.</Banner>
      <ErrorMessage message={error} />
      <PrimaryButton label="Publicar pedido gratuito" className="mt-4" onPress={submit} disabled={loading || !draft.categoryId} />
      <SecondaryButton label="Editar detalhes" className="mt-4" onPress={() => router.push(routeFor("C19"))} disabled={loading} />
    </Page>
  </DesignScreen>;
}
