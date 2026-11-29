import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  AppBar,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { catalogApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { parseAmountInput, parseMinutesInput } from "../../../shared/utils/services";

type Addon = { name: string; priceKz: string; durationMinutes: string };

export default function ProfessionalEditarServico() {
  const params = useLocalSearchParams<{ serviceId?: string }>();
  const serviceId = typeof params.serviceId === "string" ? params.serviceId : null;
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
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
    // Wait for the session before deciding the profile is missing.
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
        setIsActive(service.isActive !== false);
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
      router.replace(routeFor("P06"));
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível guardar o serviço."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar
        title={serviceId ? "Editar serviço" : "Novo serviço"}
        back
        onBack={() => router.push(routeFor("P06"))}
      />
      <Page>
        <Title>{serviceId ? "Cada detalhe conta." : "Um novo serviço."}</Title>

        {loading ? <ActivityIndicator className="mt-10" /> : null}

        {loading ? null : loadFailed ? (
          <View className="mt-6">
            <ErrorMessage message={error} onRetry={() => setReloadKey((current) => current + 1)} />
            <PrimaryButton
              label="Voltar aos serviços"
              className="mt-4"
              onPress={() => router.replace(routeFor("P06"))}
            />
          </View>
        ) : <FormStack className="mt-5">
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

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Categoria</Text>
            <View className="flex-row flex-wrap gap-2">
              {categories.map((category) => {
                const selected = category.id === categoryId;
                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => { setCategoryId(category.id); setCategoryLabel(category.name); setError(null); }}
                    className={`rounded-full px-4 py-2 ${selected ? "bg-primary" : "bg-soft"}`}
                  >
                    <Text className={`text-[13px] font-medium ${selected ? "text-white" : "text-primary"}`}>
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
              {categoryId && !categories.some((category) => category.id === categoryId) ? (
                <View className="rounded-full bg-primary px-4 py-2">
                  <Text className="text-[13px] font-medium text-white">{categoryLabel ?? "Categoria actual"}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Estado do serviço</Text>
            <Segmented
              items={["Activo", "Pausado"]}
              active={isActive ? "Activo" : "Pausado"}
              onChange={(item) => setIsActive(item === "Activo")}
            />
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
                  className="mt-2 self-start py-1 web:hover:opacity-80 active:opacity-70"
                >
                  <Text className="text-[12px] font-semibold text-error">Remover extra</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setAddons((current) => [...current, { name: "", priceKz: "", durationMinutes: "0" }])}
              className="self-start rounded-full bg-soft px-4 py-2 web:hover:bg-primary-light active:bg-primary-light"
            >
              <Text className="text-[12px] font-semibold text-primary">Adicionar extra</Text>
            </Pressable>
          </View>

          <ErrorMessage message={error} />
          <PrimaryButton
            label="Guardar serviço"
            onPress={submit}
            disabled={submitting}
          />
        </FormStack>}
      </Page>
    </DesignScreen>
  );
}
