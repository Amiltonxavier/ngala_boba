import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { providerPortfolioInputSchema, type ProviderPortfolioInput } from "@ngala/contracts";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { filesApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";

export default function ProfessionalAdicionarAoPortfolio() {
  const params = useLocalSearchParams<{ itemId?: string }>();
  const itemId = typeof params.itemId === "string" ? params.itemId : null;
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;
  const [loading, setLoading] = useState(Boolean(itemId));
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProviderPortfolioInput>({
    resolver: zodResolver(providerPortfolioInputSchema),
    defaultValues: { imageUrl: "", caption: "" },
  });

  const imageUrl = watch("imageUrl");

  useEffect(() => {
    if (!itemId) {
      setLoading(false);
      return;
    }
    if (!providerId) {
      if (!me.isLoading) {
        setError("Não foi possível identificar o teu perfil profissional.");
        setLoading(false);
      }
      return;
    }
    const load = async () => {
      setError(null);
      try {
        const page = await providersApi.portfolio(providerId, { limit: 100 });
        const item = page.items.find((entry) => entry.id === itemId);
        if (!item) {
          setError("Fotografia não encontrada no portefólio.");
          return;
        }
        setValue("caption", item.caption);
        setValue("imageUrl", item.imageUrl);
      } catch (cause) {
        setError(errorMessage(cause, "Não foi possível carregar a fotografia."));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [itemId, me.isLoading, providerId, setValue]);

  const pickImage = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Precisas de autorizar o acesso às fotografias para escolher uma imagem.");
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
      const uploaded = await filesApi.upload({
        uri: asset.uri,
        name: asset.fileName,
        mimeType: asset.mimeType,
        file: asset.file,
      });
      setValue("imageUrl", uploaded.url);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a imagem."));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: ProviderPortfolioInput) => {
    if (!providerId) {
      setError("Não foi possível identificar o teu perfil profissional.");
      return;
    }
    if (!values.imageUrl) {
      setError("Escolhe a fotografia que queres publicar.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (itemId) {
        await providersApi.updatePortfolioItem(providerId, itemId, {
          imageUrl: values.imageUrl,
          caption: values.caption.trim(),
        });
      } else {
        await providersApi.addPortfolioItem(providerId, { imageUrl: values.imageUrl, caption: values.caption.trim() });
      }
      await queryClient.invalidateQueries({ queryKey: ["provider", "portfolio", providerId] });
      await queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
      router.replace(routeFor("P08"));
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível publicar a fotografia."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title={itemId ? "Editar fotografia" : "Adicionar ao portefólio"} back onBack={() => router.push(routeFor("P08"))} />
      <Page>
        <Title>Mostra o teu melhor.</Title>

        {loading ? <ActivityIndicator className="mt-6" /> : null}

        <Pressable accessibilityRole="button" onPress={pickImage} disabled={uploading || submitting} className="mt-4 overflow-hidden rounded-[16px] border border-line bg-soft web:hover:border-primary">
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={{ width: "100%", height: 220 }} contentFit="cover" />
          ) : (
            <View className="h-[180px] items-center justify-center">
              <Text className="text-[14px] font-medium text-primary">{uploading ? "A carregar…" : "Escolher fotografia"}</Text>
            </View>
          )}
        </Pressable>
        {imageUrl ? (
          <Pressable accessibilityRole="button" onPress={pickImage} disabled={uploading || submitting} className="mt-2 self-start py-1 web:hover:opacity-80 active:opacity-70">
            <Text className="text-[12px] font-semibold text-primary underline">Trocar fotografia</Text>
          </Pressable>
        ) : null}

        <FormStack className="mt-4">
          <Controller
            control={control}
            name="caption"
            render={({ field: { value, onChange } }) => (
              <Input
                label="Legenda"
                value={value}
                onChangeText={(v) => { onChange(v); setError(null); }}
                placeholder="Ex.: Tranças box braids · Acabamento natural"
                autoCapitalize="sentences"
                maxLength={200}
                error={errors.caption?.message}
              />
            )}
          />
          <Banner>Ao publicar, confirmas que tens autorização da pessoa fotografada.</Banner>
          <ErrorMessage message={error} />
          <PrimaryButton label={itemId ? "Guardar alterações" : "Publicar fotografia"} onPress={handleSubmit(onSubmit)} disabled={submitting || uploading || loading} />
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
