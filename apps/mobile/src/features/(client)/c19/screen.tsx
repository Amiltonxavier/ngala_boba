import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { AppBar, Banner, Chip, DesignScreen, Eyebrow, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { catalogApi, filesApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { useRequestDraftStore } from "../requests/store/requestDraftStore";
import { routeFor } from "../../../shared/constants/design/routes";
import { errorMessage } from "../../../shared/utils/errors";

export default function ClientPublicarUmPedido() {
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const draft = useRequestDraftStore();
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const canContinue = Boolean(draft.categoryId && draft.title.trim().length >= 5 && draft.description.trim().length >= 10);

  const addImage = async () => {
    if (uploading) return;
    if (draft.images.length >= 3) {
      setError("Podes anexar no máximo 3 imagens.");
      return;
    }
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Precisas de autorizar o acesso às fotografias para anexar uma imagem.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      const uploaded = await filesApi.upload(
        { uri: asset.uri, name: asset.fileName, mimeType: asset.mimeType, file: asset.file },
        { purpose: "request_reference" },
      );
      draft.update({ images: [...draft.images, uploaded.url] });
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a imagem."));
    } finally {
      setUploading(false);
    }
  };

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

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink">Fotografias de referência (opcional)</Text>
          <Text className="text-[12px] leading-[16px] text-muted">
            Até 3 imagens. Os metadados de localização são removidos antes de as partilhar.
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {draft.images.map((url) => (
              <View key={url} className="w-[96px]">
                <Image source={{ uri: url }} style={{ width: 96, height: 96, borderRadius: 12 }} contentFit="cover" />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => draft.update({ images: draft.images.filter((item) => item !== url) })}
                  className="mt-1 self-start py-1 web:hover:opacity-80 active:opacity-70"
                >
                  <Text className="text-[12px] font-semibold text-error">Remover</Text>
                </Pressable>
              </View>
            ))}
            {draft.images.length < 3 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: uploading }}
                disabled={uploading}
                onPress={addImage}
                className={`h-[96px] w-[96px] items-center justify-center rounded-[12px] border border-line bg-soft px-2 web:hover:border-primary ${uploading ? "opacity-60" : ""}`}
              >
                <Text className="text-center text-[12px] font-semibold text-primary">
                  {uploading ? "A carregar…" : "Adicionar"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <Banner>A imagem é opcional. Sem fotografias, o pedido publica-se normalmente.</Banner>
        <ErrorMessage message={error} />
        <PrimaryButton label="Continuar" className="mt-1" onPress={continueToPreferences} />
      </FormStack>
    </Page>
  </DesignScreen>;
}
