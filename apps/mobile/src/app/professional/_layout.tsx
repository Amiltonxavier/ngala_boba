import { Stack } from "expo-router";
import { View } from "react-native";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";
import { RoleTabBar } from "../../shared/components/RoleTabBar";

export default function ProfessionalLayout() {
  return (
    <RoleRouteGate role="provider" publicScreens={["p01", "p02", "p03", "p04"]}>
      <View className="flex-1">
        <Stack screenOptions={{ headerShown: false }} />
        <RoleTabBar />
      </View>
    </RoleRouteGate>
  );
}
