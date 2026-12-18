import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { ImagePreview } from "../../../shared/components/ImagePreview";
import * as ImagePicker from "expo-image-picker";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { submitVerificationSchema, type SubmitVerificationInput } from "@ngala/contracts";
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
  const [picked, setPicked] = useState<{ uri: string; name: string; mimeType?: string; file?: unknown } | null>(null);
  const [loadingProvider, setLoadingProvider] = useState(!params.providerId);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SubmitVerificationInput>({
    resolver: zodResolver(submitVerificationSchema),
    defaultValues: { documentType: "id", documentUrl: "" },
  });

  const documentType = watch("documentType");

  const resolveProvider = async () => {
    setLoadingProvider(true);
    setSubmitError(null);
    try {
      const profile = await authService.me();
      if (!profile.providerId) {
        setSubmitError("Ainda não existe perfil profissional nesta conta. Cria o perfil primeiro.");
        return;
      }
      setProviderId(profile.providerId);
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível identificar o teu perfil profissional."));
    } finally {
      setLoadingProvider(false);
    }
  };

  useEffect(() => {
    if (!providerId) void resolveProvider();
  }, [providerId]);

  const pickDocument = async () => {
    setSubmitError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setSubmitError("Precisas de autorizar o acesso às fotografias para escolher o documento.");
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

  const removeDocument = () => setPicked(null);

  const onSubmit = async (values: SubmitVerificationInput) => {
    if (!providerId) {
      setSubmitError("Não encontrámos o teu perfil profissional.");
      return;
    }
    if (!picked) {
      setSubmitError("Escolhe a fotografia do documento antes de enviar.");
      return;
    }
    setUploading(true);
    setSubmitError(null);
    try {
      const uploaded = await filesApi.upload(picked);
      setValue("documentUrl", uploaded.url);
      await providersApi.submitVerification(providerId, {
        documentType: values.documentType,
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
      setSubmitError(errorMessage(cause, "Não foi possível enviar o documento para verificação."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Verificar identidade" back onBack={() => router.push(routeFor("P20"))} />
      <Page>
        <Title>Mais confiança, para todos.</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted font-body">
          2 de 3 · Os documentos são privados e usados apenas para validar a tua identidade.
        </Text>

        {loadingProvider ? (
          <ActivityIndicator className="mt-6" />
        ) : (
          <>
            <View className="mt-5">
              <Text className="mb-2 text-[13px] font-body-medium text-ink">Tipo de documento</Text>
              <View className="flex-row flex-wrap gap-2">
                {DOCUMENT_TYPES.map((type) => {
                  const selected = type === documentType;
                  return (
                    <Pressable
                      key={type}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setValue("documentType", type as SubmitVerificationInput["documentType"])}
                      className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-tile"}`}
                    >
                      <Text className={`text-[13px] font-body-medium ${selected ? "text-white" : "text-primary"}`}>
                        {documentTypeLabel(type)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {errors.documentType?.message ? (
                <Text className="mt-1 text-[12px] text-error font-body">{errors.documentType.message}</Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={pickDocument}
              disabled={uploading}
              className="mt-5 rounded-2xl border border-line bg-surface p-4 web:hover:border-primary"
            >
              <Text className="text-[15px] font-body-semibold text-ink">Fotografia do documento</Text>
              <Text className="mt-1 text-[13px] text-muted font-body">
                {picked ? `${picked.name} · Pronto a enviar` : "Toca para escolher ou fotografar"}
              </Text>
            </Pressable>
            {picked ? (
              <View className="mt-3">
                <ImagePreview
                  uri={picked.uri}
                  height={160}
                  onReplace={uploading ? undefined : pickDocument}
                  onRemove={uploading ? undefined : removeDocument}
                />
              </View>
            ) : null}

            <Banner className="mt-4">
              Usamos estes dados apenas para validar a tua identidade e proteger a comunidade.
            </Banner>

            <ErrorMessage message={submitError} />
            {submitError ? (
              <SecondaryButton label="Tentar novamente" className="mt-2" onPress={() => void resolveProvider()} />
            ) : null}
            <PrimaryButton
              label={uploading ? "A enviar…" : "Enviar para verificação"}
              className="mt-4"
              onPress={handleSubmit(onSubmit)}
              disabled={uploading || loadingProvider}
            />
          </>
        )}
      </Page>
    </DesignScreen>
  );
}
