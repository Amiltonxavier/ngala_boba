import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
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
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(itemId));
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        setCaption(item.caption);
        setImageUrl(item.imageUrl);
      } catch (cause) {
        setError(errorMessage(cause, "Não foi possível carregar a fotografia."));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [itemId, me.isLoading, providerId]);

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
      setImageUrl(uploaded.url);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a imagem."));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!providerId) {
      setError("Não foi possível identificar o teu perfil profissional.");
      return;
    }
    if (!imageUrl) {
      setError("Escolhe a fotografia que queres publicar.");
      return;
    }
    if (caption.trim().length < 2) {
      setError("Escreve uma legenda com pelo menos 2 caracteres.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (itemId) {
        await providersApi.updatePortfolioItem(providerId, itemId, {
          imageUrl,
          caption: caption.trim(),
        });
      } else {
        await providersApi.addPortfolioItem(providerId, { imageUrl, caption: caption.trim() });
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
      <AppBar
        title={itemId ? "Editar fotografia" : "Adicionar ao portefólio"}
        back
        onBack={() => router.push(routeFor("P08"))}
      />
      <Page>
        <Title>Mostra o teu melhor.</Title>

        {loading ? <ActivityIndicator className="mt-6" /> : null}

        <Pressable
          accessibilityRole="button"
          onPress={pickImage}
          disabled={uploading || submitting}
          className="mt-4 overflow-hidden rounded-[16px] border border-line bg-soft web:hover:border-primary"
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={{ width: "100%", height: 220 }} contentFit="cover" />
          ) : (
            <View className="h-[180px] items-center justify-center">
              <Text className="text-[14px] font-medium text-primary">
                {uploading ? "A carregar…" : "Escolher fotografia"}
              </Text>
            </View>
          )}
        </Pressable>
        {imageUrl ? (
          <Pressable
            accessibilityRole="button"
            onPress={pickImage}
            disabled={uploading || submitting}
            className="mt-2 self-start py-1 web:hover:opacity-80 active:opacity-70"
          >
            <Text className="text-[12px] font-semibold text-primary underline">Trocar fotografia</Text>
          </Pressable>
        ) : null}

        <FormStack className="mt-4">
          <Input
            label="Legenda"
            value={caption}
            onChangeText={(value) => { setCaption(value); setError(null); }}
            placeholder="Ex.: Tranças box braids · Acabamento natural"
            autoCapitalize="sentences"
            maxLength={200}
          />
          <Banner>
            Ao publicar, confirmas que tens autorização da pessoa fotografada.
          </Banner>
          <ErrorMessage message={error} />
          <PrimaryButton
            label={itemId ? "Guardar alterações" : "Publicar fotografia"}
            onPress={submit}
            disabled={submitting || uploading || loading}
          />
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
