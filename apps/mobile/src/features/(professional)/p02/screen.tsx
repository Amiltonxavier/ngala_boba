import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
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
import { catalogApi, filesApi, geographyApi, providersApi } from "../../../services";
import { authService } from "../../auth/services/authService";
import { ApiError } from "../../../shared/utils/envelope";
import { errorMessage } from "../../../shared/utils/errors";

type CategoryOption = { id: string; name: string };

export default function ProfessionalConfigurarPerfil() {
  const params = useLocalSearchParams<{ providerId?: string }>();
  const initialProviderId = typeof params.providerId === "string" ? params.providerId : null;
  const [providerId, setProviderId] = useState<string | null>(initialProviderId);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [radius, setRadius] = useState("25");
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [profileCategories, setProfileCategories] = useState<CategoryOption[]>([]);
  const [neighborhood, setNeighborhood] = useState<string | null>(null);
  const [zones, setZones] = useState<Array<{ id: string; name: string; latitude: number; longitude: number }>>([]);
  const queryClient = useQueryClient();
  const [loadingData, setLoadingData] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOptions = async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [allCategories, allZones] = await Promise.all([
        catalogApi.categories(),
        geographyApi.list({ type: "municipality" }),
      ]);
      setCategories(allCategories.filter((category) => !category.parentId).map(({ id, name }) => ({ id, name })));
      setZones(
        allZones.map((zone) => ({
          id: zone.id,
          name: zone.name,
          latitude: Number(zone.latitude ?? 0),
          longitude: Number(zone.longitude ?? 0),
        })),
      );
    } catch (cause) {
      setDataError(errorMessage(cause, "Não foi possível carregar especialidades e zonas."));
    } finally {
      setLoadingData(false);
    }
  };

  const loadProfile = async () => {
    try {
      let id = initialProviderId;
      if (!id) {
        const me = await authService.me();
        id = me.providerId;
      }
      if (!id) return;
      const detail = await providersApi.get(id);
      setProviderId(id);
      setDisplayName(detail.displayName);
      setBio(detail.bio);
      setCategoryIds(detail.categories.map((item) => item.category.id));
      setProfileCategories(detail.categories.map((item) => ({ id: item.category.id, name: item.category.name })));
      setNeighborhood(detail.neighborhood);
      setRadius(String(Number(detail.serviceRadiusKm ?? 25)));
      if (detail.photoUrl) setPhoto({ url: detail.photoUrl, name: "Fotografia actual" });
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar o teu perfil."));
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    void loadOptions();
    void loadProfile();
    // Options load once; the profile is resolved from the route or the session.
  }, []);

  useEffect(() => {
    // The current neighbourhood may only appear after the options load.
    if (zoneId || !neighborhood || zones.length === 0) return;
    const current = zones.find((zone) => zone.name === neighborhood);
    if (current) setZoneId(current.id);
  }, [zones, neighborhood, zoneId]);

  const pickPhoto = async () => {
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
    setUploadingPhoto(true);
    try {
      const uploaded = await filesApi.upload({
        uri: asset.uri,
        name: asset.fileName,
        mimeType: asset.mimeType,
        file: asset.file,
      });
      setPhoto({ url: uploaded.url, name: asset.fileName ?? "Fotografia de perfil" });
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a fotografia."));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const toggleCategory = (id: string) => {
    setError(null);
    setCategoryIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  };

  const submit = async () => {
    const zone = zones.find((item) => item.id === zoneId);
    const radiusKm = Number(radius.replace(",", "."));
    if (displayName.trim().length < 2) {
      setError("Indica o nome profissional com pelo menos 2 caracteres.");
      return;
    }
    if (bio.trim().length < 10) {
      setError("Apresenta o teu trabalho com pelo menos 10 caracteres.");
      return;
    }
    if (categoryIds.length === 0) {
      setError("Escolhe pelo menos uma especialidade.");
      return;
    }
    if (!zone) {
      setError("Escolhe a zona onde atendes.");
      return;
    }
    if (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 100) {
      setError("O raio de atendimento deve estar entre 1 e 100 km.");
      return;
    }

    const input = {
      displayName: displayName.trim(),
      bio: bio.trim(),
      categoryIds,
      city: "Luanda",
      neighborhood: zone.name,
      latitude: zone.latitude,
      longitude: zone.longitude,
      serviceRadiusKm: radiusKm,
      modalities: ["salon" as const],
      ...(photo ? { photoUrl: photo.url } : {}),
    };

    setSubmitting(true);
    setError(null);
    try {
      if (providerId) {
        await providersApi.update(providerId, input);
        await queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
        router.replace(routeFor("P20"));
        return;
      }
      const provider = await providersApi.create(input);
      await authService.refreshSession();
      router.replace({
        pathname: String(routeFor("P03")),
        params: { providerId: provider.id },
      });
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : "";
      if (code === "PROVIDER_PROFILE_EXISTS") {
        setError("Já existe um perfil profissional nesta conta. Continua para a verificação.");
        return;
      }
      setError(errorMessage(cause, "Não foi possível guardar o perfil profissional."));
    } finally {
      setSubmitting(false);
    }
  };

  const editing = Boolean(providerId);
  const categoryOptions = [
    ...categories,
    ...profileCategories.filter((item) => !categories.some((category) => category.id === item.id)),
  ];

  return (
    <DesignScreen>
      <AppBar title={editing ? "Editar perfil" : "Configurar perfil"} back onBack={() => router.back()} />
      <Page>
        <Title>{editing ? "Actualiza o teu perfil." : "Apresenta o teu trabalho."}</Title>
        <Text className="mt-2 text-[15px] leading-[21px] text-muted">
          {editing ? "As alterações aparecem no teu perfil público." : "1 de 3 · Dados profissionais"}
        </Text>

        {loadingProfile ? <ActivityIndicator className="mt-6" /> : null}

        <FormStack className="mt-5">
          <Input
            label="Nome profissional"
            value={displayName}
            onChangeText={(value) => { setDisplayName(value); setError(null); }}
            placeholder="Como queres ser apresentado"
            autoCapitalize="words"
            maxLength={120}
          />
          <Input
            label="Apresentação"
            value={bio}
            onChangeText={(value) => { setBio(value); setError(null); }}
            placeholder="Conta o que fazes e a tua experiência"
            autoCapitalize="sentences"
            multiline
            maxLength={2000}
          />

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Especialidades</Text>
            {loadingData && categories.length === 0 ? (
              <ActivityIndicator />
            ) : (
              <View className="flex-row flex-wrap gap-2">
                {categoryOptions.map((category) => {
                  const selected = categoryIds.includes(category.id);
                  return (
                    <Pressable
                      key={category.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => toggleCategory(category.id)}
                      className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-soft"}`}
                    >
                      <Text className={`text-[13px] font-medium ${selected ? "text-white" : "text-primary"}`}>
                        {category.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Zona onde atendes</Text>
            {loadingData && zones.length === 0 ? (
              <ActivityIndicator />
            ) : (
              <View className="flex-row flex-wrap gap-2">
                {zones.map((zone) => {
                  const selected = zone.id === zoneId;
                  return (
                    <Pressable
                      key={zone.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => { setZoneId(zone.id); setError(null); }}
                      className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-soft"}`}
                    >
                      <Text className={`text-[13px] font-medium ${selected ? "text-white" : "text-primary"}`}>
                        {zone.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <Input
            label="Raio de atendimento (km)"
            value={radius}
            onChangeText={(value) => { setRadius(value); setError(null); }}
            keyboardType="number-pad"
            placeholder="25"
          />

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Fotografia de perfil · opcional</Text>
            <Pressable
              accessibilityRole="button"
              onPress={pickPhoto}
              disabled={uploadingPhoto}
              className="h-[55px] items-center justify-center rounded-[12px] border border-line bg-surface web:hover:border-primary"
            >
              {uploadingPhoto ? (
                <ActivityIndicator />
              ) : (
                <Text className="text-[14px] font-medium text-primary">
                  {photo ? photo.name : "Escolher fotografia"}
                </Text>
              )}
            </Pressable>
          </View>

          <ErrorMessage message={dataError} onRetry={() => void loadOptions()} />
          <ErrorMessage message={error} />
          <Banner>
            No MVP o atendimento acontece no teu estabelecimento. Indica a zona onde recebes os clientes.
          </Banner>

          <PrimaryButton
            label={editing ? "Guardar alterações" : "Continuar para verificação"}
            onPress={submit}
            disabled={submitting || uploadingPhoto || loadingData || loadingProfile}
          />
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
