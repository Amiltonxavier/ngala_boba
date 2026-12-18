import { colors } from "../../../theme/tokens";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Switch, Text, View } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { serviceEditorFormSchema, type ServiceEditorFormInput } from "@ngala/contracts";
import { FormStack, Input, MoneyInput, MinutesInput, SelectField } from "../../../shared/ui";
import { ErrorMessage } from "../../../shared/ui";
import { catalogApi, filesApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { parseAmountInput, parseMinutesInput } from "../../../shared/utils/services";
import { SERVICE_MODE_OPTIONS, normalizeServiceMode, serviceModeShortLabel } from "../../../shared/utils/serviceMode";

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

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [categoryLabel, setCategoryLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(serviceId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ServiceEditorFormInput>({
    resolver: zodResolver(serviceEditorFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "",
      duration: "",
      categoryId: null,
      serviceMode: "ESTABLISHMENT",
      homeSurchargePercent: "0",
      isActive: true,
      photos: [],
      addons: [],
    },
  });

  const { fields: addonFields, append: appendAddon, remove: removeAddon } = useFieldArray({ control, name: "addons" });

  const name = watch("name");
  const description = watch("description");
  const price = watch("price");
  const duration = watch("duration");
  const categoryId = watch("categoryId");
  const serviceMode = watch("serviceMode");
  const homeSurchargePercent = watch("homeSurchargePercent");
  const isActive = watch("isActive");
  const photos = watch("photos") ?? [];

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
        setValue("name", service.name);
        setValue("description", service.description);
        setValue("price", String(service.priceKz));
        setValue("duration", String(service.durationMinutes));
        setValue("categoryId", service.categoryId ?? service.category?.id ?? null);
        setCategoryLabel(service.category?.name ?? null);
        setValue("serviceMode", normalizeServiceMode(service.serviceMode));
        setValue("homeSurchargePercent", String(service.homeSurchargePercent ?? 0));
        setValue("isActive", service.isActive !== false);
        setValue("photos", service.photos ?? []);
        setValue(
          "addons",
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
  }, [me.isLoading, providerId, reloadKey, serviceId, setValue]);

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
      setValue("photos", [...photos, uploaded.url]);
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar a fotografia."));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: ServiceEditorFormInput) => {
    const priceKz = parseAmountInput(values.price);
    const durationMinutes = parseMinutesInput(values.duration);
    if (values.name.trim().length < 3) {
      setError("O nome do serviço deve ter pelo menos 3 caracteres.");
      return;
    }
    if (values.description.trim().length < 10) {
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
    if (!values.categoryId) {
      setError("Escolhe a categoria do serviço.");
      return;
    }
    const surcharge = Number(values.homeSurchargePercent || 0);
    if (values.serviceMode !== "ESTABLISHMENT" && (!Number.isInteger(surcharge) || surcharge < 0 || surcharge > 100)) {
      setError("O acréscimo ao domicílio deve estar entre 0 e 100%.");
      return;
    }
    const addonInput: Array<{ name: string; priceKz: number; durationMinutes: number }> = [];
    for (const addon of values.addons ?? []) {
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
      name: values.name.trim(),
      description: values.description.trim(),
      categoryId: values.categoryId,
      priceKz,
      durationMinutes,
      modalities: ["salon" as const],
      serviceMode: values.serviceMode,
      homeSurchargePercent: values.serviceMode === "ESTABLISHMENT" ? 0 : surcharge,
      photos: values.photos ?? [],
      addons: addonInput,
      isActive: values.isActive,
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
      {loading ? <ActivityIndicator className="mt-10" /> : null}

      {loading ? null : loadFailed ? (
        <View className="mt-6">
          <ErrorMessage message={error} onRetry={() => setReloadKey((current) => current + 1)} />
          {onCancel ? (
            <Pressable accessibilityRole="button" onPress={onCancel} className="mt-4 self-start rounded-full bg-tile px-4 py-2">
              <Text className="text-[12px] font-body-semibold text-primary">Voltar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FormStack className="mt-5">
          <Controller control={control} name="name" render={({ field: { value, onChange } }) => (
            <Input label="Nome do serviço" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="Ex.: Tranças box braids" autoCapitalize="sentences" maxLength={120} error={errors.name?.message} />
          )} />
          <Controller control={control} name="description" render={({ field: { value, onChange } }) => (
            <Input label="O que está incluído" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="Ex.: preparação, material e finalização." autoCapitalize="sentences" multiline maxLength={2000} error={errors.description?.message} />
          )} />
          <Controller control={control} name="price" render={({ field: { value, onChange } }) => (
            <MoneyInput label="Preço final · Kz" value={value} onChangeText={(v) => { onChange(v); setError(null); }} error={errors.price?.message} />
          )} />
          <Controller control={control} name="duration" render={({ field: { value, onChange } }) => (
            <MinutesInput label="Duração do serviço (minutos)" value={value} onChangeText={(v) => { onChange(v); setError(null); }} error={errors.duration?.message} />
          )} />

          <SelectField label="Categoria" value={categoryId} options={categoryOptions} onSelect={(value) => { setValue("categoryId", value); setCategoryLabel(categories.find((category) => category.id === value)?.name ?? null); setError(null); }} placeholder="Escolhe a categoria" searchable />

          <View>
            <Text className="mb-2 text-[13px] font-body-medium text-ink">Onde o serviço acontece</Text>
            <View className="flex-row flex-wrap gap-2">
              {SERVICE_MODE_OPTIONS.map((option) => (
                <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: serviceMode === option.value }} onPress={() => { setValue("serviceMode", option.value); setError(null); }} className={`rounded-full px-4 py-2 ${serviceMode === option.value ? "bg-primary" : "border border-line bg-surface"}`}>
                  <Text className={`text-[13px] font-body-semibold ${serviceMode === option.value ? "text-surface" : "text-muted"}`}>{serviceModeShortLabel(option.value)}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {serviceMode !== "ESTABLISHMENT" ? (
            <View>
              <Controller control={control} name="homeSurchargePercent" render={({ field: { value, onChange } }) => (
                <Input label="Acréscimo ao domicílio · %" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="Ex.: 10" keyboardType="number-pad" error={errors.homeSurchargePercent?.message} />
              )} />
              <Pressable accessibilityRole="button" onPress={() => router.push("/professional/travel-config")} className="mt-2 self-start">
                <Text className="text-[12px] font-body-semibold text-primary">Configurar deslocação e escalões →</Text>
              </Pressable>
            </View>
          ) : null}

          <View>
            <Text className="mb-2 text-[13px] font-body-medium text-ink">Fotografias do serviço · opcional</Text>
            <View className="mb-2 flex-row flex-wrap gap-2">
              <Pressable accessibilityRole="button" disabled={uploading || photos.length >= 6} onPress={() => void pickPhoto()} className={`h-[88px] w-[88px] items-center justify-center rounded-xl border-2 border-dashed border-line ${uploading || photos.length >= 6 ? "opacity-60" : ""}`}>
                <Text className="text-[24px] font-heading text-primary">+</Text>
                <Text className="text-[11px] font-body-semibold text-primary">Adicionar</Text>
              </Pressable>
              {photos.map((photo) => (
                <View key={photo} className="relative">
                  <Image source={{ uri: photo }} className="h-[88px] w-[88px] rounded-xl" resizeMode="cover" />
                  <Pressable accessibilityRole="button" accessibilityLabel="Remover fotografia" onPress={() => setValue("photos", photos.filter((item) => item !== photo))} className="absolute -right-1 -top-1 h-6 w-6 items-center justify-center rounded-full bg-ink">
                    <Text className="text-[13px] font-body-bold text-surface">×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
            <Text className="mb-2 text-[12px] leading-[18px] text-muted font-body">Mostra o resultado do serviço. Podes adicionar até 6 fotografias.</Text>
          </View>

          <View className="flex-row items-center justify-between rounded-2xl bg-tile p-3">
            <View>
              <Text className="text-[13px] font-body-medium text-ink">Serviço activo</Text>
              <Text className="text-[12px] text-muted font-body">Visível para os clientes</Text>
            </View>
            <Switch value={isActive} onValueChange={(value) => setValue("isActive", value)} trackColor={{ false: colors.line, true: colors.primaryDark }} />
          </View>

          <View>
            <Text className="mb-2 text-[13px] font-body-medium text-ink">Extras · opcional</Text>
            {addonFields.map((field, index) => (
              <View key={field.id} className="mb-3 rounded-2xl bg-tile p-3">
                <Controller control={control} name={`addons.${index}.name`} render={({ field: { value, onChange } }) => (
                  <Input label={`Extra ${index + 1}`} value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="Ex.: Tratamento adicional" autoCapitalize="sentences" />
                )} />
                <View className="mt-2 flex-row gap-2">
                  <View className="flex-1">
                    <Controller control={control} name={`addons.${index}.priceKz`} render={({ field: { value, onChange } }) => (
                      <Input label="Preço · Kz" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="Ex.: 3000" keyboardType="number-pad" />
                    )} />
                  </View>
                  <View className="flex-1">
                    <Controller control={control} name={`addons.${index}.durationMinutes`} render={({ field: { value, onChange } }) => (
                      <Input label="Minutos" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="0" keyboardType="number-pad" />
                    )} />
                  </View>
                </View>
                <Pressable accessibilityRole="button" onPress={() => removeAddon(index)} className="mt-2 self-start py-1">
                  <Text className="text-[12px] font-body-semibold text-error">Remover extra</Text>
                </Pressable>
              </View>
            ))}
            <Pressable accessibilityRole="button" onPress={() => appendAddon({ name: "", priceKz: "", durationMinutes: "0" })} className="self-start rounded-full bg-tile px-4 py-2">
              <Text className="text-[12px] font-body-semibold text-primary">Adicionar extra</Text>
            </Pressable>
          </View>

          <ErrorMessage message={error} />
          <View className="flex-row gap-2">
            {onCancel ? (
              <Pressable accessibilityRole="button" onPress={onCancel} disabled={submitting} className="h-[54px] flex-1 items-center justify-center rounded-2xl bg-tile">
                <Text className="text-[16px] font-body-semibold text-primary">Cancelar</Text>
              </Pressable>
            ) : null}
            <View className="flex-1">
              <Pressable accessibilityRole="button" disabled={submitting || !name?.trim() || !price?.trim() || !duration?.trim() || !categoryId} onPress={() => { void handleSubmit(onSubmit)(); }} className={`h-[54px] w-full items-center justify-center rounded-2xl bg-primary ${submitting || !name?.trim() || !price?.trim() || !duration?.trim() || !categoryId ? "opacity-60" : ""}`}>
                <Text className="text-[16px] font-body-semibold text-surface">{submitting ? "A guardar…" : "Guardar serviço"}</Text>
              </Pressable>
            </View>
          </View>
        </FormStack>
      )}
    </View>
  );
}
