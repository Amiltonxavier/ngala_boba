import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, Chip, DesignScreen, Eyebrow, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { catalogApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { useRequestDraftStore } from "../requests/store/requestDraftStore";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPublicarUmPedido() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const draft = useRequestDraftStore();
  const [error, setError] = useState<string | null>(null);
  const canContinue = Boolean(draft.categoryId && draft.title.trim().length >= 5 && draft.description.trim().length >= 10);

  const continueToPreferences = () => {
    if (!canContinue) {
      setError("Escolhe uma categoria e preenche o título e a descrição.");
      return;
    }
    setError(null);
    router.push(routeFor("C20"));
  };

  return <DesignScreen>
    <AppBar title="Publicar um pedido" back onBack={() => router.push(routeFor("C07"))} />
    <Page>
      <Eyebrow>PEDIDO DE PROPOSTAS · 1 DE 3</Eyebrow>
      <Title className="mt-4">Conta-nos o que precisas.</Title>
      <Text className="mt-3 text-[15px] leading-[21px] text-muted">Recebe propostas e escolhe com calma. Publicar é gratuito.</Text>

      <View className="mt-6 gap-3">
        <Text className="text-[13px] font-medium text-ink">Categoria</Text>
        {categories.isLoading ? <ActivityIndicator /> : null}
        <ErrorMessage message={categories.error instanceof Error ? categories.error.message : null} onRetry={() => void categories.refetch()} />
        <View className="flex-row flex-wrap gap-2">
          {categories.data?.map((category) => <Chip key={category.id} label={category.name} active={draft.categoryId === category.id} onPress={() => { draft.update({ categoryId: category.id, categoryName: category.name }); setError(null); }} />)}
        </View>
      </View>

      <FormStack className="mt-5">
        <Input label="Título do pedido" value={draft.title} onChangeText={(title) => { draft.update({ title }); setError(null); }} placeholder="Ex.: tranças para um evento" autoCapitalize="sentences" />
        <Input label="Descreve o serviço" value={draft.description} onChangeText={(description) => { draft.update({ description }); setError(null); }} placeholder="Inclui os detalhes que ajudam a preparar uma proposta" autoCapitalize="sentences" />
        <ErrorMessage message={error} />
        <PrimaryButton label="Continuar" className="mt-1" onPress={continueToPreferences} />
      </FormStack>
    </Page>
  </DesignScreen>;
}
