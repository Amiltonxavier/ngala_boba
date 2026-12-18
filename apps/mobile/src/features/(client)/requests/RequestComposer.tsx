import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import {
  Banner,
  Card,
  Chip,
  Eyebrow,
  Page,
  PrimaryButton,
  SecondaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { catalogApi, filesApi, requestsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useRequestDraftStore } from "./store/requestDraftStore";
import { useLocationStore } from "../store/locationStore";
import { useAutomaticLocation } from "../location/useAutomaticLocation";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";
import { SERVICE_MODE_OPTIONS, serviceModeLabel, serviceModeShortLabel } from "../../../shared/utils/serviceMode";
import { errorMessage } from "../../../shared/utils/errors";
import { useNow } from "../../../shared/hooks/useNow";
import { dateHasPassed } from "../../../shared/utils/availability";
import type { Modality } from "@ngala/contracts";
import { useEffect } from "react";

const modalities: Array<{ value: Modality; label: string }> = [
  { value: "salon", label: "No estabelecimento" },
];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value: string) =>
  isoDate.test(value) &&
  !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export type RequestComposerProps = {
  initialStep?: 1 | 2 | 3;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function RequestComposer({ initialStep = 1, onSuccess, onCancel }: RequestComposerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const categories = useApiQuery(["catalog", "categories"], catalogApi.categories);
  const draft = useRequestDraftStore();
  const savedCity = useLocationStore((state) => state.city);
  const savedNeighborhood = useLocationStore((state) => state.neighborhood);
  const now = useNow();
  const token = useSessionStore((state) => state.accessToken);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  useAutomaticLocation();

  useEffect(() => {
    draft.update({
      ...(draft.city.trim() ? {} : { city: savedCity }),
      ...(draft.neighborhood.trim() ? {} : { neighborhood: savedNeighborhood }),
    });
  }, [savedCity, savedNeighborhood]);

  const canContinue1 = Boolean(draft.categoryId && draft.title.trim().length >= 5 && draft.description.trim().length >= 10);
  const canContinue2 = draft.city.trim().length >= 2 && draft.neighborhood.trim().length >= 2 && isValidDate(draft.desiredDate) && !dateHasPassed(draft.desiredDate, now);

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

  const submit = async () => {
    if (!token) {
      setError("Inicia sessão para publicar o teu pedido.");
      return;
    }
    setLoading(true);
    setError(null);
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
      onSuccess?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível publicar o pedido.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    draft.reset();
    onCancel?.();
  };

  if (step === 1) {
    return (
      <View>
        <Eyebrow>PEDIDO DE PROPOSTAS · 1 DE 3</Eyebrow>
        <Title className="mt-4">Conta-nos o que precisas.</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted font-body">Recebe propostas e escolhe com calma. Publicar é gratuito.</Text>

        <View className="mt-6 gap-3">
          <Text className="text-[13px] font-body-medium text-ink">Categoria</Text>
          {categories.isLoading ? <ActivityIndicator /> : null}
          <ErrorMessage message={categories.error instanceof Error ? categories.error.message : null} onRetry={() => void categories.refetch()} />
          <View className="flex-row flex-wrap gap-2">
            {categories.data?.map((category) => (
              <Chip
                key={category.id}
                label={category.name}
                active={draft.categoryId === category.id}
                onPress={() => { draft.update({ categoryId: category.id, categoryName: category.name }); setError(null); }}
              />
            ))}
          </View>
        </View>

        <FormStack className="mt-5">
          <Input label="Título do pedido" value={draft.title} onChangeText={(title) => { draft.update({ title }); setError(null); }} placeholder="Ex.: tranças para um evento" autoCapitalize="sentences" />
          <Input label="Descreve o serviço" value={draft.description} onChangeText={(description) => { draft.update({ description }); setError(null); }} placeholder="Inclui os detalhes que ajudam a preparar uma proposta" autoCapitalize="sentences" />

          <View className="gap-2">
            <Text className="text-[13px] font-body-medium text-ink">Fotografias de referência (opcional)</Text>
            <Text className="text-[12px] leading-[16px] text-muted font-body">
              Até 3 imagens. Os metadados de localização são removidos antes de as partilhar.
            </Text>
            <View className="flex-row flex-wrap gap-3">
              {draft.images.map((url) => (
                <View key={url} className="w-[96px]">
                  <Image source={{ uri: url }} style={{ width: 96, height: 96, borderRadius: 12 }} contentFit="cover" />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => draft.update({ images: draft.images.filter((item) => item !== url) })}
                    className="mt-1 self-start py-1"
                  >
                    <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
                  </Pressable>
                </View>
              ))}
              {draft.images.length < 3 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: uploading }}
                  disabled={uploading}
                  onPress={addImage}
                  className={`h-[96px] w-[96px] items-center justify-center rounded-xl border border-line bg-tile px-2 ${uploading ? "opacity-60" : ""}`}
                >
                  <Text className="text-center text-[12px] font-body-semibold text-primary">
                    {uploading ? "A carregar…" : "Adicionar"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <Banner>A imagem é opcional. Sem fotografias, o pedido publica-se normalmente.</Banner>
          <ErrorMessage message={error} />
          <View className="flex-row gap-2">
            {onCancel ? (
              <Pressable
                accessibilityRole="button"
                onPress={handleCancel}
                className="h-[54px] flex-1 items-center justify-center rounded-2xl bg-tile"
              >
                <Text className="text-[16px] font-body-semibold text-primary">Cancelar</Text>
              </Pressable>
            ) : null}
            <View className="flex-1">
              <PrimaryButton
                label="Continuar"
                onPress={() => {
                  if (!canContinue1) {
                    setError("Escolhe uma categoria e preenche o título e a descrição.");
                    return;
                  }
                  setError(null);
                  setStep(2);
                }}
              />
            </View>
          </View>
        </FormStack>
      </View>
    );
  }

  if (step === 2) {
    return (
      <View>
        <Eyebrow>PEDIDO DE PROPOSTAS · 2 DE 3</Eyebrow>
        <Title className="mt-4">Onde e quando?</Title>
        <View className="mt-6 gap-3">
          <Text className="text-[13px] font-body-medium text-ink">Tipo de atendimento</Text>
          <View className="flex-row flex-wrap gap-2">
            {modalities.map((item) => (
              <Chip key={item.value} label={item.label} active={draft.modality === item.value} onPress={() => draft.update({ modality: item.value })} />
            ))}
          </View>
        </View>
        <FormStack className="mt-5">
          <Input label="Cidade" value={draft.city} onChangeText={(city) => { draft.update({ city }); setError(null); }} placeholder="Luanda" autoCapitalize="words" error={error && draft.city.trim().length < 2 ? error : null} />
          <Input label="Bairro ou zona" value={draft.neighborhood} onChangeText={(neighborhood) => { draft.update({ neighborhood }); setError(null); }} placeholder="Talatona" autoCapitalize="words" error={error && draft.neighborhood.trim().length < 2 ? error : null} />
          <Input label="Data preferida" value={draft.desiredDate} onChangeText={(desiredDate) => { draft.update({ desiredDate }); setError(null); }} placeholder="AAAA-MM-DD" keyboardType="default" error={error && !isValidDate(draft.desiredDate) ? error : dateHasPassed(draft.desiredDate, now) ? "Esta data já passou. Escolhe hoje ou um dia futuro." : null} />
          <ErrorMessage message={error} />
          <Banner>Os profissionais vêem a zona e a data do pedido. A aplicação não pede a tua morada.</Banner>
          <View className="flex-row gap-2">
            {onCancel ? (
              <Pressable
                accessibilityRole="button"
                onPress={handleCancel}
                className="h-[54px] flex-1 items-center justify-center rounded-2xl bg-tile"
              >
                <Text className="text-[16px] font-body-semibold text-primary">Cancelar</Text>
              </Pressable>
            ) : null}
            <View className="flex-1">
              <PrimaryButton
                label="Rever pedido"
                onPress={() => {
                  if (!canContinue2) {
                    setError("Indica a cidade, a zona e uma data no formato AAAA-MM-DD.");
                    return;
                  }
                  setError(null);
                  setStep(3);
                }}
              />
            </View>
          </View>
          <SecondaryButton label="Voltar" onPress={() => setStep(1)} />
        </FormStack>
      </View>
    );
  }

  return (
    <View>
      <Eyebrow>PEDIDO DE PROPOSTAS · 3 DE 3</Eyebrow>
      <Title className="mt-4">Pronto para publicar?</Title>
      <View className="mt-5">
        <Card>
          <Text className="text-[16px] font-body-bold text-ink">{draft.title || "Sem título"}</Text>
          <Text className="mt-2 text-[13px] text-muted font-body">{draft.categoryName} · {draft.city}, {draft.neighborhood} · {draft.desiredDate}</Text>
          <Text className="mt-3 text-[15px] leading-[21px] text-ink font-body">{draft.description}</Text>
          <Text className="mt-2 text-[13px] font-body-medium text-primary">{serviceModeLabel(draft.serviceMode)}</Text>
        </Card>
        <View className="mt-4">
          <Text className="mb-2 text-[13px] font-body-medium text-ink">Onde precisas do serviço?</Text>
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} className="mt-4">
            {draft.images.map((url) => (
              <Image key={url} source={{ uri: url }} style={{ width: 120, height: 120, borderRadius: 14 }} contentFit="cover" />
            ))}
          </ScrollView>
        ) : null}
      </View>
      <Banner className="mt-3">Os profissionais vêem a zona e os detalhes do serviço. A aplicação não pede a tua morada.</Banner>
      <ErrorMessage message={error} />
      <View className="mt-4 gap-3">
        <PrimaryButton label="Publicar pedido gratuito" onPress={submit} loading={loading} disabled={loading || !draft.categoryId} />
        <SecondaryButton label="Editar detalhes" onPress={() => setStep(1)} disabled={loading} />
        {onCancel ? <SecondaryButton label="Cancelar" onPress={handleCancel} disabled={loading} /> : null}
      </View>
    </View>
  );
}
