import { useEffect, useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import {
  FormStack,
  Input,
  SelectField,
} from "../../../shared/ui";
import { ErrorMessage } from "../../../shared/ui";
import { catalogApi, filesApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { parseAmountInput, parseMinutesInput } from "../../../shared/utils/services";
import { SERVICE_MODE_OPTIONS, normalizeServiceMode, serviceModeShortLabel } from "../../../shared/utils/serviceMode";
import { Title } from "../../../shared/components/design";

type Addon = { name: string; priceKz: string; durationMinutes: string };

export type ServiceEditorProps = {
  serviceId?: string | null;
  providerId?: string | null;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function ServiceEditor({ serviceId = null, providerId: providerIdProp = null, onSuccess, onCancel }: ServiceEditorProps) {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = providerIdProp ?? me.data?.providerId ?? null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [serviceMode, setServiceMode] = useState<"ESTABLISHMENT" | "DOMICILE" | "BOTH">("ESTABLISHMENT");
  const [homeSurchargePercent, setHomeSurchargePercent] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [categoryLabel, setCategoryLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(serviceId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void catalogApi
      .categories()
      .then((list) => setCategories(list.filter((category) => !category.parentId).map(({ id, name }) => ({ id, name }))))
      .catch((cause) => setError(errorMessage(cause, "Não foi possível carregar as categorias.")));
  }, []);

  useEffect(() => {
    if (!serviceId) {
      setLoading(false);
      return;
    }
    if (!providerId) {
      if (!me.isLoading) {
        setLoadFailed(true);
        setError("Não foi possível identificar o teu perfil profissional.");
        setLoading(false);
      }
      return;
    }

    const load = async () => {
      setLoading(true);
      setLoadFailed(false);
      setError(null);
      try {
        const services = await providersApi.services(providerId);
        const service = services.find((item) => item.id === serviceId);
        if (!service) {
          setLoadFailed(true);
          setError("Serviço não encontrado no teu catálogo.");
          return;
        }
        setName(service.name);
        setDescription(service.description);
        setPrice(String(service.priceKz));
        setDuration(String(service.durationMinutes));
        setCategoryId(service.categoryId ?? service.category?.id ?? null);
        setCategoryLabel(service.category?.name ?? null);
        setServiceMode(normalizeServiceMode(service.serviceMode));
        setHomeSurchargePercent(String(service.homeSurchargePercent ?? 0));
        setIsActive(service.isActive !== false);
        setPhotos(service.photos ?? []);
        setAddons(
          service.addons.map((addon) => ({
            name: addon.name,
            priceKz: String(addon.priceKz),
            durationMinutes: String(addon.durationMinutes),
          })),
        );
      } catch (cause) {
        setLoadFailed(true);
        setError(errorMessage(cause, "Não foi possível carregar o serviço."));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [me.isLoading, providerId, reloadKey, serviceId]);

  const pickPhoto = async () => {
    setError(null);
    if (photos.length >= 6) {
      setError("Podes adicionar até 6 fotografias por serviço.");
      return;
    }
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
      setPhotos((current) => [...current, uploaded.url]);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a fotografia."));
    } finally {
      setUploading(false);
    }
  };

  const updateAddon = (index: number, patch: Partial<Addon>) => {
    setAddons((current) => current.map((addon, position) => (position === index ? { ...addon, ...patch } : addon)));
  };

  const submit = async () => {
    const priceKz = parseAmountInput(price);
    const durationMinutes = parseMinutesInput(duration);
    if (name.trim().length < 3) {
      setError("O nome do serviço deve ter pelo menos 3 caracteres.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Descreve o serviço com pelo menos 10 caracteres.");
      return;
    }
    if (priceKz === null || priceKz < 100) {
      setError("Indica um preço final de pelo menos 100 Kz.");
      return;
    }
    if (durationMinutes === null || durationMinutes < 15 || durationMinutes > 480) {
      setError("A duração deve estar entre 15 e 480 minutos.");
      return;
    }
    if (!categoryId) {
      setError("Escolhe a categoria do serviço.");
      return;
    }
    const surcharge = Number(homeSurchargePercent || 0);
    if (serviceMode !== "ESTABLISHMENT" && (!Number.isInteger(surcharge) || surcharge < 0 || surcharge > 100)) {
      setError("O acréscimo ao domicílio deve estar entre 0 e 100%.");
      return;
    }
    const addonInput: Array<{ name: string; priceKz: number; durationMinutes: number }> = [];
    for (const addon of addons) {
      const addonPrice = parseAmountInput(addon.priceKz);
      const addonDuration = parseMinutesInput(addon.durationMinutes) ?? 0;
      if (addon.name.trim().length < 2) {
        setError("Cada extra precisa de um nome com pelo menos 2 caracteres.");
        return;
      }
      if (addonPrice === null) {
        setError(`Indica o preço do extra “${addon.name.trim()}”.`);
        return;
      }
      addonInput.push({ name: addon.name.trim(), priceKz: addonPrice, durationMinutes: addonDuration });
    }

    const input = {
      name: name.trim(),
      description: description.trim(),
      categoryId,
      priceKz,
      durationMinutes,
      modalities: ["salon" as const],
      serviceMode,
      homeSurchargePercent: serviceMode === "ESTABLISHMENT" ? 0 : surcharge,
      photos,
      addons: addonInput,
      isActive,
    };

    setSubmitting(true);
    setError(null);
    try {
      if (serviceId) await catalogApi.updateService(serviceId, input);
      else await catalogApi.createService(input);
      await queryClient.invalidateQueries({ queryKey: ["provider", "services", providerId] });
      await queryClient.invalidateQueries({ queryKey: ["provider", "profile", providerId] });
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      onSuccess?.();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível guardar o serviço."));
    } finally {
      setSubmitting(false);
    }
  };

  const categoryOptions = categories.map((category) => ({ value: category.id, label: category.name }));
  if (categoryId && categoryLabel && !categories.some((category) => category.id === categoryId)) {
    categoryOptions.unshift({ value: categoryId, label: categoryLabel });
  }

  return (
    <View>
      <Title>{serviceId ? "Editar serviço" : "Novo serviço"}</Title>

      {loading ? <ActivityIndicator className="mt-10" /> : null}

      {loading ? null : loadFailed ? (
        <View className="mt-6">
          <ErrorMessage message={error} onRetry={() => setReloadKey((current) => current + 1)} />
          {onCancel ? (
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              className="mt-4 self-start rounded-full bg-soft px-4 py-2"
            >
              <Text className="text-[12px] font-semibold text-primary">Voltar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FormStack className="mt-5">
          <Input
            label="Nome do serviço"
            value={name}
            onChangeText={(value) => { setName(value); setError(null); }}
            placeholder="Ex.: Tranças box braids"
            autoCapitalize="sentences"
            maxLength={120}
          />
          <Input
            label="O que está incluído"
            value={description}
            onChangeText={(value) => { setDescription(value); setError(null); }}
            placeholder="Ex.: preparação, material e finalização."
            autoCapitalize="sentences"
            multiline
            maxLength={2000}
          />
          <Input
            label="Preço final · Kz"
            value={price}
            onChangeText={(value) => { setPrice(value); setError(null); }}
            placeholder="Ex.: 18000"
            keyboardType="number-pad"
          />
          <Input
            label="Duração do serviço (minutos)"
            value={duration}
            onChangeText={(value) => { setDuration(value); setError(null); }}
            placeholder="Ex.: 120"
            keyboardType="number-pad"
          />

          <SelectField
            label="Categoria"
            value={categoryId}
            options={categoryOptions}
            onSelect={(value) => {
              setCategoryId(value);
              setCategoryLabel(categories.find((category) => category.id === value)?.name ?? null);
              setError(null);
            }}
            placeholder="Escolhe a categoria"
            searchable
          />

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Onde o serviço acontece</Text>
            <View className="flex-row flex-wrap gap-2">
              {SERVICE_MODE_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: serviceMode === option.value }}
                  onPress={() => { setServiceMode(option.value); setError(null); }}
                  className={`rounded-full px-4 py-2 ${serviceMode === option.value ? "bg-primary" : "border border-line bg-surface"}`}
                >
                  <Text className={`text-[13px] font-semibold ${serviceMode === option.value ? "text-surface" : "text-muted"}`}>
                    {serviceModeShortLabel(option.value)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {serviceMode !== "ESTABLISHMENT" ? (
            <View>
              <Input
                label="Acréscimo ao domicílio · %"
                value={homeSurchargePercent}
                onChangeText={(value) => { setHomeSurchargePercent(value); setError(null); }}
                placeholder="Ex.: 10"
                keyboardType="number-pad"
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/professional/travel-config")}
                className="mt-2 self-start"
              >
                <Text className="text-[12px] font-semibold text-primary">Configurar deslocação e escalões →</Text>
              </Pressable>
            </View>
          ) : null}

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Fotografias do serviço · opcional</Text>
            {photos.length ? (
              <View className="mb-2 flex-row flex-wrap gap-2">
                {photos.map((photo) => (
                  <View key={photo} className="relative">
                    <Image source={{ uri: photo }} className="h-[88px] w-[88px] rounded-[12px]" resizeMode="cover" />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remover fotografia"
                      onPress={() => setPhotos((current) => current.filter((item) => item !== photo))}
                      className="absolute -right-1 -top-1 h-6 w-6 items-center justify-center rounded-full bg-ink"
                    >
                      <Text className="text-[13px] font-bold text-surface">×</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="mb-2 text-[12px] leading-[18px] text-muted">
                Mostra o resultado do serviço. Podes adicionar até 6 fotografias.
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={uploading || photos.length >= 6}
              onPress={() => void pickPhoto()}
              className={`self-start rounded-full bg-soft px-4 py-2 ${uploading || photos.length >= 6 ? "opacity-60" : ""}`}
            >
              <Text className="text-[12px] font-semibold text-primary">
                {uploading ? "A carregar…" : photos.length ? "Adicionar outra fotografia" : "Adicionar fotografia"}
              </Text>
            </Pressable>
          </View>

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Estado do serviço</Text>
            <View className="flex-row gap-2">
              {["Activo", "Pausado"].map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: (isActive ? "Activo" : "Pausado") === item }}
                  onPress={() => setIsActive(item === "Activo")}
                  className={`rounded-full px-4 py-2 ${(isActive ? "Activo" : "Pausado") === item ? "bg-primary" : "border border-line bg-surface"}`}
                >
                  <Text className={`text-[13px] font-semibold ${(isActive ? "Activo" : "Pausado") === item ? "text-surface" : "text-muted"}`}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Extras · opcional</Text>
            {addons.map((addon, index) => (
              <View key={`addon-${index}`} className="mb-3 rounded-[14px] bg-soft p-3">
                <Input
                  label={`Extra ${index + 1}`}
                  value={addon.name}
                  onChangeText={(value) => updateAddon(index, { name: value })}
                  placeholder="Ex.: Tratamento adicional"
                  autoCapitalize="sentences"
                />
                <View className="mt-2 flex-row gap-2">
                  <View className="flex-1">
                    <Input
                      label="Preço · Kz"
                      value={addon.priceKz}
                      onChangeText={(value) => updateAddon(index, { priceKz: value })}
                      placeholder="Ex.: 3000"
                      keyboardType="number-pad"
                    />
                  </View>
                  <View className="flex-1">
                    <Input
                      label="Minutos"
                      value={addon.durationMinutes}
                      onChangeText={(value) => updateAddon(index, { durationMinutes: value })}
                      placeholder="0"
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setAddons((current) => current.filter((_, position) => position !== index))}
                  className="mt-2 self-start py-1"
                >
                  <Text className="text-[12px] font-semibold text-error">Remover extra</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setAddons((current) => [...current, { name: "", priceKz: "", durationMinutes: "0" }])}
              className="self-start rounded-full bg-soft px-4 py-2"
            >
              <Text className="text-[12px] font-semibold text-primary">Adicionar extra</Text>
            </Pressable>
          </View>

          <ErrorMessage message={error} />
          <View className="flex-row gap-2">
            {onCancel ? (
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                disabled={submitting}
                className="h-[54px] flex-1 items-center justify-center rounded-[14px] bg-soft"
              >
                <Text className="text-[16px] font-semibold text-primary">Cancelar</Text>
              </Pressable>
            ) : null}
            <View className="flex-1">
              <Pressable
                accessibilityRole="button"
                disabled={submitting}
                onPress={() => void submit()}
                className={`h-[54px] w-full items-center justify-center rounded-[14px] bg-primary ${submitting ? "opacity-60" : ""}`}
              >
                <Text className="text-[16px] font-semibold text-surface">
                  {submitting ? "A guardar…" : "Guardar serviço"}
                </Text>
              </Pressable>
            </View>
          </View>
        </FormStack>
      )}
    </View>
  );
}
