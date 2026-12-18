import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { travelConfigFormSchema, type TravelConfigFormInput } from "@ngala/contracts";
import { AppBar, DesignScreen, Page, Title } from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";

export default function ProfessionalTravelConfig() {
  const me = useCurrentUser();
  const queryClient = useQueryClient();
  const configQuery = useQuery({
    queryKey: ["provider", "travel-config"],
    queryFn: () => providersApi.travelConfig(),
    enabled: Boolean(me.data?.providerId),
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TravelConfigFormInput>({
    resolver: zodResolver(travelConfigFormSchema),
    defaultValues: {
      baseLatitude: "",
      baseLongitude: "",
      maxRadiusKm: "",
      minValueKz: "",
      distanceFactor: "1.3",
      tiers: [
        { distanceUpToKm: "3", feeKz: "500" },
        { distanceUpToKm: "8", feeKz: "1500" },
        { distanceUpToKm: "15", feeKz: "3000" },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "tiers" });

  useEffect(() => {
    const data = configQuery.data as Record<string, unknown> | undefined;
    if (!data) return;
    if (Array.isArray(data.suggested) && !Array.isArray(data.tiers)) {
      setValue(
        "tiers",
        (data.suggested as Array<{ distanceUpToKm: number; feeKz: number }>).map((tier) => ({
          distanceUpToKm: String(tier.distanceUpToKm),
          feeKz: String(tier.feeKz),
        })),
      );
      return;
    }
    if (typeof data.baseLatitude === "number") setValue("baseLatitude", String(data.baseLatitude));
    if (typeof data.baseLongitude === "number") setValue("baseLongitude", String(data.baseLongitude));
    if (typeof data.maxRadiusKm === "number") setValue("maxRadiusKm", String(data.maxRadiusKm));
    if (data.minValueKz === null) setValue("minValueKz", "");
    else if (typeof data.minValueKz === "number") setValue("minValueKz", String(data.minValueKz));
    if (typeof data.distanceFactor === "number") setValue("distanceFactor", String(data.distanceFactor));
    if (Array.isArray(data.tiers)) {
      setValue(
        "tiers",
        (data.tiers as Array<{ distanceUpToKm: number; feeKz: number }>).map((tier) => ({
          distanceUpToKm: String(tier.distanceUpToKm),
          feeKz: String(tier.feeKz),
        })),
      );
    }
  }, [configQuery.data, setValue]);

  const onSubmit = async (values: TravelConfigFormInput) => {
    setError(null);
    setSuccess(null);
    const lat = Number(values.baseLatitude);
    const lng = Number(values.baseLongitude);
    const radius = Number(values.maxRadiusKm);
    const factor = Number(values.distanceFactor);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError("Latitude base inválida.");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError("Longitude base inválida.");
      return;
    }
    if (!Number.isInteger(radius) || radius <= 0) {
      setError("Raio máximo inválido.");
      return;
    }
    if (!Number.isFinite(factor) || factor <= 0) {
      setError("Fator de distância inválido.");
      return;
    }
    const parsedTiers = values.tiers.map((tier) => ({
      distanceUpToKm: Number(tier.distanceUpToKm),
      feeKz: Number(tier.feeKz),
    }));
    if (parsedTiers.some((tier) => !Number.isInteger(tier.distanceUpToKm) || tier.distanceUpToKm <= 0)) {
      setError("Distância do escalão inválida.");
      return;
    }
    if (parsedTiers.some((tier) => !Number.isInteger(tier.feeKz) || tier.feeKz < 0)) {
      setError("Taxa de escalão inválida.");
      return;
    }
    if (parsedTiers.length === 0) {
      setError("Indica pelo menos um escalão.");
      return;
    }
    const minRaw = values.minValueKz?.trim() ?? "";
    const min = minRaw === "" ? null : Number(minRaw);
    if (min !== null && (!Number.isInteger(min) || min < 0)) {
      setError("Valor mínimo inválido.");
      return;
    }

    setLoading(true);
    try {
      await providersApi.upsertTravelConfig({
        baseLatitude: lat,
        baseLongitude: lng,
        maxRadiusKm: radius,
        minValueKz: min,
        distanceFactor: factor,
        tiers: parsedTiers,
      });
      await queryClient.invalidateQueries({ queryKey: ["provider", "travel-config"] });
      setSuccess("Configuração de deslocação guardada.");
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível guardar a configuração."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Configurar deslocação" back onBack={() => router.back()} />
      <Page>
        <Title>Deslocação ao domicílio</Title>
        <Text className="mt-2 text-[13px] leading-[19px] text-muted font-body">
          Define o ponto base, o raio máximo e os escalões de taxa por distância.
        </Text>

        {configQuery.isLoading ? <ActivityIndicator className="mt-6" /> : null}
        <ErrorMessage message={configQuery.error instanceof Error ? configQuery.error.message : null} onRetry={() => void configQuery.refetch()} />

        <FormStack className="mt-5">
          <Controller control={control} name="baseLatitude" render={({ field: { value, onChange } }) => (
            <Input label="Latitude base" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="-8.9" error={errors.baseLatitude?.message} />
          )} />
          <Controller control={control} name="baseLongitude" render={({ field: { value, onChange } }) => (
            <Input label="Longitude base" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="13.2" error={errors.baseLongitude?.message} />
          )} />
          <Controller control={control} name="maxRadiusKm" render={({ field: { value, onChange } }) => (
            <Input label="Raio máximo · km" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="15" keyboardType="number-pad" error={errors.maxRadiusKm?.message} />
          )} />
          <Controller control={control} name="minValueKz" render={({ field: { value, onChange } }) => (
            <Input label="Valor mínimo · Kz (opcional)" value={value ?? ""} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="0" keyboardType="number-pad" error={errors.minValueKz?.message} />
          )} />
          <Controller control={control} name="distanceFactor" render={({ field: { value, onChange } }) => (
            <Input label="Fator de distância" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="1.3" error={errors.distanceFactor?.message} />
          )} />

          <View>
            <Text className="mb-2 text-[13px] font-body-medium text-ink">Escalões de taxa</Text>
            {fields.map((field, index) => (
              <View key={field.id} className="mb-3 rounded-2xl bg-tile p-3">
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Controller control={control} name={`tiers.${index}.distanceUpToKm`} render={({ field: { value, onChange } }) => (
                      <Input label="Até · km" value={value} onChangeText={onChange} placeholder="3" keyboardType="number-pad" />
                    )} />
                  </View>
                  <View className="flex-1">
                    <Controller control={control} name={`tiers.${index}.feeKz`} render={({ field: { value, onChange } }) => (
                      <Input label="Taxa · Kz" value={value} onChangeText={onChange} placeholder="500" keyboardType="number-pad" />
                    )} />
                  </View>
                </View>
                <Pressable accessibilityRole="button" onPress={() => remove(index)} className="mt-2 self-start py-1">
                  <Text className="text-[12px] font-body-semibold text-error">Remover escalão</Text>
                </Pressable>
              </View>
            ))}
            <Pressable accessibilityRole="button" onPress={() => append({ distanceUpToKm: "", feeKz: "" })} className="self-start rounded-full bg-tile px-4 py-2">
              <Text className="text-[12px] font-body-semibold text-primary">Adicionar escalão</Text>
            </Pressable>
          </View>

          <ErrorMessage message={error} />
          {success ? <Text className="text-[13px] font-body-medium text-primary">{success}</Text> : null}

          <Pressable accessibilityRole="button" disabled={loading} onPress={() => { void handleSubmit(onSubmit)(); }} className={`h-[54px] w-full items-center justify-center rounded-2xl bg-primary ${loading ? "opacity-60" : ""}`}>
            <Text className="text-[16px] font-body-semibold text-surface">{loading ? "A guardar…" : "Guardar configuração"}</Text>
          </Pressable>
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
