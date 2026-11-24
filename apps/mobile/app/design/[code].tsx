import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { FigcraftScreen } from "../../src/components/FigcraftScreen";
import { designScreens } from "../../src/design/registry";

/** One Expo Router route for every screen in the FigCraft reference (C01–C60, P01–P24, E01–E12, A01–A16). */
export default function DesignScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const spec = designScreens[String(code ?? "").toUpperCase()];

  if (!spec) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Text className="text-[17px] text-ink">Ecrã não encontrado</Text>
      </View>
    );
  }

  return <FigcraftScreen spec={spec} />;
}
