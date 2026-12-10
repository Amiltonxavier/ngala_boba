import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { AppBar, DesignScreen, Page, Title } from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";

type TierDraft = { distanceUpToKm: string; feeKz: string };

const DEFAULT_TIERS: TierDraft[] = [
  { distanceUpToKm: "3", feeKz: "500" },
  { distanceUpToKm: "8", feeKz: "1500" },
  { distanceUpToKm: "15", feeKz: "3000" },
];

export default function ProfessionalTravelConfig() {
  const me = useCurrentUser();
  const queryClient = useQueryClient();
  const configQuery = useQuery({
    queryKey: ["provider", "travel-config"],
    queryFn: () => providersApi.travelConfig(),
    enabled: Boolean(me.data?.providerId),
  });

  const [baseLatitude, setBaseLatitude] = useState("");
  const [baseLongitude, setBaseLongitude] = useState("");
  const [maxRadiusKm, setMaxRadiusKm] = useState("");
  const [minValueKz, setMinValueKz] = useState("");
  const [distanceFactor, setDistanceFactor] = useState("1.3");
  const [tiers, setTiers] = useState<TierDraft[]>(DEFAULT_TIERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const data = configQuery.data as Record<string, unknown> | undefined;
    if (!data) return;
    if (Array.isArray(data.suggested) && !Array.isArray(data.tiers)) {
      setTiers(
        (data.suggested as Array<{ distanceUpToKm: number; feeKz: number }>).map((tier) => ({
          distanceUpToKm: String(tier.distanceUpToKm),
          feeKz: String(tier.feeKz),
        })),
      );
      return;
    }
    if (typeof data.baseLatitude === "number") setBaseLatitude(String(data.baseLatitude));
    if (typeof data.baseLongitude === "number") setBaseLongitude(String(data.baseLongitude));
    if (typeof data.maxRadiusKm === "number") setMaxRadiusKm(String(data.maxRadiusKm));
    if (data.minValueKz === null) setMinValueKz("");
    else if (typeof data.minValueKz === "number") setMinValueKz(String(data.minValueKz));
    if (typeof data.distanceFactor === "number") setDistanceFactor(String(data.distanceFactor));
    if (Array.isArray(data.tiers)) {
      setTiers(
        (data.tiers as Array<{ distanceUpToKm: number; feeKz: number }>).map((tier) => ({
          distanceUpToKm: String(tier.distanceUpToKm),
          feeKz: String(tier.feeKz),
        })),
      );
    }
  }, [configQuery.data]);

  const updateTier = (index: number, patch: Partial<TierDraft>) => {
    setTiers((current) => current.map((tier, position) => (position === index ? { ...tier, ...patch } : tier)));
  };

  const submit = async () => {
    setError(null);
    setSuccess(null);
    const lat = Number(baseLatitude);
    const lng = Number(baseLongitude);
    const radius = Number(maxRadiusKm);
    const factor = Number(distanceFactor);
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
    const parsedTiers = tiers.map((tier) => ({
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
    const min = minValueKz.trim() === "" ? null : Number(minValueKz);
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
        <Text className="mt-2 text-[13px] leading-[19px] text-muted">
          Define o ponto base, o raio máximo e os escalões de taxa por distância.
        </Text>

        {configQuery.isLoading ? <ActivityIndicator className="mt-6" /> : null}
        <ErrorMessage message={configQuery.error instanceof Error ? configQuery.error.message : null} onRetry={() => void configQuery.refetch()} />

        <FormStack className="mt-5">
          <Input label="Latitude base" value={baseLatitude} onChangeText={(value) => { setBaseLatitude(value); setError(null); }} placeholder="-8.9" keyboardType="default" />
          <Input label="Longitude base" value={baseLongitude} onChangeText={(value) => { setBaseLongitude(value); setError(null); }} placeholder="13.2" keyboardType="default" />
          <Input label="Raio máximo · km" value={maxRadiusKm} onChangeText={(value) => { setMaxRadiusKm(value); setError(null); }} placeholder="15" keyboardType="number-pad" />
          <Input label="Valor mínimo · Kz (opcional)" value={minValueKz} onChangeText={(value) => { setMinValueKz(value); setError(null); }} placeholder="0" keyboardType="number-pad" />
          <Input label="Fator de distância" value={distanceFactor} onChangeText={(value) => { setDistanceFactor(value); setError(null); }} placeholder="1.3" keyboardType="default" />

          <View>
            <Text className="mb-2 text-[13px] font-medium text-ink">Escalões de taxa</Text>
            {tiers.map((tier, index) => (
              <View key={`tier-${index}`} className="mb-3 rounded-[14px] bg-soft p-3">
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Input
                      label="Até · km"
                      value={tier.distanceUpToKm}
                      onChangeText={(value) => updateTier(index, { distanceUpToKm: value })}
                      placeholder="3"
                      keyboardType="number-pad"
                    />
                  </View>
                  <View className="flex-1">
                    <Input
                      label="Taxa · Kz"
                      value={tier.feeKz}
                      onChangeText={(value) => updateTier(index, { feeKz: value })}
                      placeholder="500"
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setTiers((current) => current.filter((_, position) => position !== index))}
                  className="mt-2 self-start py-1"
                >
                  <Text className="text-[12px] font-semibold text-error">Remover escalão</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setTiers((current) => [...current, { distanceUpToKm: "", feeKz: "" }])}
              className="self-start rounded-full bg-soft px-4 py-2"
            >
              <Text className="text-[12px] font-semibold text-primary">Adicionar escalão</Text>
            </Pressable>
          </View>

          <ErrorMessage message={error} />
          {success ? <Text className="text-[13px] font-medium text-primary">{success}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => void submit()}
            className={`h-[54px] w-full items-center justify-center rounded-[14px] bg-primary ${loading ? "opacity-60" : ""}`}
          >
            <Text className="text-[16px] font-semibold text-surface">{loading ? "A guardar…" : "Guardar configuração"}</Text>
          </Pressable>
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
