import { useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, Banner, Card, DesignScreen, Eyebrow, Page, PrimaryButton, SecondaryButton, Title } from "../../../shared/components/design";
import { requestsApi } from "../../../services";
import { ErrorMessage } from "../../../shared/ui";
import { useRequestDraftStore } from "../requests/store/requestDraftStore";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReverEPublicar() {
  const draft = useRequestDraftStore();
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
        desiredDate: draft.desiredDate,
        city: draft.city.trim(),
        neighborhood: draft.neighborhood.trim(),
      });
      draft.reset();
      router.replace(routeFor("C22"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível publicar o pedido.");
    } finally { setLoading(false); }
  };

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
          <Text className="mt-2 text-[13px] font-medium text-primary">{draft.modality === "home" ? "Ao domicílio" : draft.modality === "salon" ? "No estabelecimento" : "A combinar"}</Text>
        </Card>
      </View>
      <Banner className="mt-3">Os profissionais vêem a zona e os detalhes do serviço, mas não a tua morada exacta.</Banner>
      <ErrorMessage message={error} />
      <PrimaryButton label="Publicar pedido gratuito" className="mt-4" onPress={submit} disabled={loading || !draft.categoryId} />
      <SecondaryButton label="Editar detalhes" className="mt-4" onPress={() => router.push(routeFor("C19"))} disabled={loading} />
    </Page>
  </DesignScreen>;
}
