import { ActivityIndicator, Text, View } from "react-native";
import { Card, PrimaryButton, SecondaryButton } from "../../../shared/components/design";
import type { AutomaticLocationStatus } from "./useAutomaticLocation";

export function LocationNotice({
  status,
  message,
  onRetry,
  onManual,
}: {
  status: AutomaticLocationStatus;
  message: string | null;
  onRetry: () => void;
  onManual: () => void;
}) {
  if (status === "saved" || status === "idle") return null;

  return (
    <Card className="mt-4">
      <Text className="text-[15px] font-body-bold text-ink">Onde procuras?</Text>
      {status === "loading" ? (
        <View className="mt-3 flex-row items-center gap-2">
          <ActivityIndicator />
          <Text className="flex-1 text-[13px] leading-[18px] text-muted font-body">
            A pedir a localização para mostrar profissionais perto de ti…
          </Text>
        </View>
      ) : (
        <Text className="mt-2 text-[13px] leading-[18px] text-muted font-body">
          {message ?? "Não foi possível usar a localização automática."}
        </Text>
      )}
      {status !== "loading" ? (
        <>
          <PrimaryButton label="Definir zona manualmente" className="mt-3" onPress={onManual} />
          {status === "error" ? (
            <SecondaryButton label="Tentar localização outra vez" className="mt-2" onPress={onRetry} />
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
