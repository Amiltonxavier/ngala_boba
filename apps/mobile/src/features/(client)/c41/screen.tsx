import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfileSchema, type UpdateProfileInput } from "@ngala/contracts";
import { AppBar, Avatar, DesignScreen, Page, SecondaryButton, Title } from "../../../shared/components/design";
import { Button, ErrorMessage, FormStack, Input, PhoneInput } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { authService } from "../../auth/services/authService";
import { filesApi } from "../../../services";
import type { UploadableFile } from "../../../shared/utils/upload";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useSessionStore } from "../../../store/sessionStore";
import { routeFor } from "../../../shared/constants/design/routes";
import { useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { filtersForLocation } from "../../../shared/utils/discovery";

export default function ClientEditarPerfil() {
  const token = useSessionStore((state) => state.accessToken);
  const sessionUser = useSessionStore((state) => state.user);
  const queryClient = useQueryClient();
  const profile = useApiQuery(["auth", "me"], authService.me, { enabled: Boolean(token) });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { fullName: "", phone: "", city: null, neighborhood: null, locationSource: "manual" },
  });

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pickedAvatar, setPickedAvatar] = useState<UploadableFile | null>(null);
  const [avatarCleared, setAvatarCleared] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (!profile.data) return;
    reset({
      fullName: profile.data.fullName ?? "",
      phone: profile.data.phone ?? "",
      city: profile.data.city ?? null,
      neighborhood: profile.data.neighborhood ?? null,
      locationSource: "manual",
    });
  }, [profile.data, reset]);

  const pickAvatar = async () => {
    setSubmitError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setSubmitError("Precisas de autorizar o acesso às fotografias para escolher uma imagem.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setAvatarCleared(false);
    setPickedAvatar({
      uri: asset.uri,
      name: asset.fileName,
      mimeType: asset.mimeType,
      file: asset.file,
    });
  };

  const removeAvatar = () => {
    setPickedAvatar(null);
    setAvatarCleared(true);
  };

  const save = async (values: UpdateProfileInput) => {
    if (!token) { setSubmitError("Inicia sessão para editar o teu perfil."); return; }
    setSubmitError(null);
    let avatarUrl: string | null | undefined = profile.data?.avatarUrl ?? null;
    if (avatarCleared) {
      avatarUrl = null;
    } else if (pickedAvatar) {
      setUploadingAvatar(true);
      try {
        const uploaded = await filesApi.upload(pickedAvatar);
        avatarUrl = uploaded.url;
      } catch (cause) {
        setSubmitError(errorMessage(cause, "Não foi possível carregar a fotografia."));
        return;
      } finally {
        setUploadingAvatar(false);
      }
    }
    // if user removed preview? we don't track removal separately; allow clearing by setting null only if explicitly removed
    try {
      const updated = await authService.updateProfile({
        fullName: (values.fullName ?? "").trim() || undefined,
        phone: values.phone ?? undefined,
        city: values.city?.trim() ? values.city.trim() : null,
        neighborhood: values.neighborhood?.trim() ? values.neighborhood.trim() : null,
        locationSource: "manual",
        avatarUrl,
      });
      queryClient.setQueryData(["auth", "me"], updated);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          fullName: updated.fullName,
          city: updated.city,
          neighborhood: updated.neighborhood,
        });
      }
      useLocationStore.getState().hydrate(updated.city, updated.neighborhood);
      useDiscoveryStore
        .getState()
        .applyFilters(
          filtersForLocation(
            useDiscoveryStore.getState().filters,
            updated.city ?? "",
            updated.neighborhood ?? "",
          ),
        );
      router.replace(routeFor("C29"));
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível guardar as alterações."));
    }
  };

  const missingPhone = Boolean(profile.data) && !profile.data?.phone;

  return (
    <DesignScreen>
      <AppBar title="Editar perfil" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>Os teus dados.</Title>
        {profile.isLoading ? <Text className="mt-4 text-[13px] text-muted font-body">A carregar o perfil…</Text> : null}
        <View className="mt-5 flex-row items-center">
          {(() => {
            const previewUri = avatarCleared ? null : (pickedAvatar?.uri ?? profile.data?.avatarUrl ?? null);
            if (previewUri) {
              return <Image source={{ uri: previewUri }} style={{ width: 56, height: 56, borderRadius: 28 }} contentFit="cover" />;
            }
            return <Avatar name={profile.data?.fullName ?? sessionUser?.fullName ?? "?"} size={56} uri={null} />;
          })()}
          <View className="ml-4 flex-1 gap-2">
            <Text className="text-[13px] leading-[18px] text-muted font-body">
              {avatarCleared || (!pickedAvatar && !profile.data?.avatarUrl)
                ? "A tua conta ainda não tem fotografia de perfil."
                : "A tua fotografia de perfil está associada a esta conta."}
            </Text>
            <View className="flex-row gap-3">
              <Pressable accessibilityRole="button" onPress={pickAvatar} disabled={uploadingAvatar} className="py-1 web:hover:opacity-80 active:opacity-70">
                <Text className="text-[12px] font-body-semibold text-primary">{pickedAvatar ? "Trocar" : "Escolher fotografia"}</Text>
              </Pressable>
              {(pickedAvatar || profile.data?.avatarUrl) && !avatarCleared ? (
                <Pressable accessibilityRole="button" onPress={removeAvatar} disabled={uploadingAvatar} className="py-1 web:hover:opacity-80 active:opacity-70">
                  <Text className="text-[12px] font-body-semibold text-error">Remover</Text>
                </Pressable>
              ) : null}
            </View>
            {uploadingAvatar ? <ActivityIndicator /> : null}
          </View>
        </View>
        <Text className="mt-4 text-[13px] leading-[18px] text-muted font-body">E-mail · {profile.data?.email ?? sessionUser?.email ?? ""}</Text>
        {missingPhone ? (
          <Text className="mt-3 text-[13px] leading-[18px] text-primary font-body">
            Adiciona o teu telemóvel para continuares a usar a conta.
          </Text>
        ) : null}
        <FormStack className="mt-5">
          <Controller
            control={control}
            name="fullName"
            render={({ field: { value, onChange } }) => (
              <Input label="Nome completo" value={value ?? ""} onChangeText={onChange} placeholder="O teu nome" autoCapitalize="words" autoComplete="name" error={errors.fullName?.message} />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange } }) => (
              <PhoneInput value={value ?? ""} onChangeText={onChange} error={errors.phone?.message} />
            )}
          />
          <Controller
            control={control}
            name="city"
            render={({ field: { value, onChange } }) => (
              <Input label="Cidade" value={value ?? ""} onChangeText={(v) => onChange(v === "" ? null : v)} placeholder="Luanda" autoCapitalize="words" error={errors.city?.message} />
            )}
          />
          <Controller
            control={control}
            name="neighborhood"
            render={({ field: { value, onChange } }) => (
              <Input label="Bairro ou zona" value={value ?? ""} onChangeText={(v) => onChange(v === "" ? null : v)} placeholder="Talatona" autoCapitalize="words" error={errors.neighborhood?.message} />
            )}
          />
          <Text className="text-[12px] leading-[16px] text-muted font-body">O telemóvel é obrigatório. Deixar a cidade ou o bairro vazio remove esse dado do perfil.</Text>
          <ErrorMessage message={submitError ?? (profile.error ? errorMessage(profile.error, "Não foi possível carregar o perfil.") : null)} onRetry={() => void profile.refetch()} />
          <Button title="Guardar alterações" onPress={handleSubmit(save)} loading={isSubmitting} disabled={!token} />
        </FormStack>
        <SecondaryButton label="Descartar alterações" className="mt-4" onPress={() => router.replace(routeFor("C29"))} disabled={isSubmitting} />
      </Page>
    </DesignScreen>
  );
}
