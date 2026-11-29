import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { filesApi, providersApi } from "../../../services";
import type { ProviderDocumentType } from "../../../services/types";
import { authService } from "../../auth/services/authService";
import { ApiError } from "../../../shared/utils/envelope";
import { errorMessage } from "../../../shared/utils/errors";
import { documentTypeLabel } from "../../../shared/utils/onboarding";

const DOCUMENT_TYPES: ProviderDocumentType[] = ["id", "passport", "professional_license"];

export default function ProfessionalVerificarIdentidade() {
  const params = useLocalSearchParams<{ providerId?: string }>();
  const [providerId, setProviderId] = useState(typeof params.providerId === "string" ? params.providerId : null);
  const [documentType, setDocumentType] = useState<ProviderDocumentType>("id");
  const [picked, setPicked] = useState<{ uri: string; name: string; mimeType?: string; file?: unknown } | null>(null);
  const [loadingProvider, setLoadingProvider] = useState(!params.providerId);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resolveProvider = async () => {
    setLoadingProvider(true);
    setError(null);
    try {
      const profile = await authService.me();
      if (!profile.providerId) {
        setError("Ainda não existe perfil profissional nesta conta. Cria o perfil primeiro.");
        return;
      }
      setProviderId(profile.providerId);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível identificar o teu perfil profissional."));
    } finally {
      setLoadingProvider(false);
    }
  };

  useEffect(() => {
    if (!providerId) void resolveProvider();
  }, [providerId]);

  const pickDocument = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Precisas de autorizar o acesso às fotografias para escolher o documento.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPicked({
      uri: asset.uri,
      name: asset.fileName ?? "documento.jpg",
      mimeType: asset.mimeType,
      file: asset.file,
    });
  };

  const submit = async () => {
    if (!providerId) {
      setError("Não encontrámos o teu perfil profissional.");
      return;
    }
    if (!picked) {
      setError("Escolhe a fotografia do documento antes de enviar.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const uploaded = await filesApi.upload(picked);
      await providersApi.submitVerification(providerId, {
        documentType,
        documentUrl: uploaded.url,
      });
      router.replace({
        pathname: String(routeFor("P04")),
        params: { providerId },
      });
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "";
      if (code === "VERIFICATION_ALREADY_PENDING") {
        router.replace({
          pathname: String(routeFor("P04")),
          params: { providerId },
        });
        return;
      }
      setError(errorMessage(cause, "Não foi possível enviar o documento para verificação."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Verificar identidade" back onBack={() => router.push(routeFor("P02"))} />
      <Page>
        <Title>Mais confiança, para todos.</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted">
          2 de 3 · Os documentos são privados e usados apenas para validar a tua identidade.
        </Text>

        {loadingProvider ? (
          <ActivityIndicator className="mt-6" />
        ) : (
          <>
            <View className="mt-5">
              <Text className="mb-2 text-[13px] font-medium text-ink">Tipo de documento</Text>
              <View className="flex-row flex-wrap gap-2">
                {DOCUMENT_TYPES.map((type) => {
                  const selected = type === documentType;
                  return (
                    <Pressable
                      key={type}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => { setDocumentType(type); setError(null); }}
                      className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-soft"}`}
                    >
                      <Text className={`text-[13px] font-medium ${selected ? "text-white" : "text-primary"}`}>
                        {documentTypeLabel(type)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={pickDocument}
              disabled={submitting}
              className="mt-5 rounded-[14px] border border-line bg-surface p-4 web:hover:border-primary"
            >
              <Text className="text-[15px] font-semibold text-ink">
                Fotografia do documento
              </Text>
              <Text className="mt-1 text-[13px] text-muted">
                {picked ? `${picked.name} · Pronto a enviar` : "Toca para escolher ou fotografar"}
              </Text>
            </Pressable>

            <Banner className="mt-4">
              Usamos estes dados apenas para validar a tua identidade e proteger a comunidade.
            </Banner>

            <ErrorMessage message={error} />
            {error ? (
              <SecondaryButton
                label="Tentar novamente"
                className="mt-2"
                onPress={() => void resolveProvider()}
              />
            ) : null}
            <PrimaryButton
              label="Enviar para verificação"
              className="mt-4"
              onPress={submit}
              disabled={submitting || loadingProvider}
            />
          </>
        )}
      </Page>
    </DesignScreen>
  );
}
