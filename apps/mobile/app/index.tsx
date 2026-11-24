import { Redirect, router } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../src/components/ui";
import { useAuth } from "../src/lib/auth-store";

export default function WelcomeScreen() {
  const token = useAuth((state) => state.token);
  if (token) return <Redirect href="/(tabs)" />;

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["top", "bottom"]}>
      <View className="flex-1 px-6 pt-8">
        <View className="mt-6">
          <Text className="text-[46px] font-bold leading-[52px] text-primary">ngala boba</Text>
          <Text className="mt-1 text-[14px] font-semibold uppercase tracking-[3px] text-gold">
            Estou aqui
          </Text>
        </View>

        <View className="mt-10 h-[270px] items-center justify-center rounded-[28px] bg-[#EED9CF]">
          <Text className="text-[90px]">💇🏾‍♀️</Text>
        </View>

        <Text className="mt-10 text-[34px] font-bold leading-[40px] text-ink">
          O teu próximo cuidado começa aqui.
        </Text>
        <Text className="mt-4 text-[16px] leading-6 text-muted">
          Encontra profissionais de beleza e bem-estar de confiança em Luanda e reserva em minutos.
        </Text>
      </View>

      <View className="gap-3 px-6 pb-6">
        <Button label="Começar" onPress={() => router.push("/auth/register")} />
        <Button label="Já tenho conta" variant="outline" onPress={() => router.push("/auth/otp")} />
        <Button
          label="Ver telas do guia visual"
          variant="ghost"
          className="mt-1"
          onPress={() => router.push("/design/c01")}
        />
        <Text className="mt-3 text-center text-[12px] text-muted">
          Estou aqui. É o que significa Ngala boba.
        </Text>
      </View>
    </SafeAreaView>
  );
}
