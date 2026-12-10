import { Stack } from "expo-router";
import { View } from "react-native";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";
import { RoleTabBar } from "../../shared/components/RoleTabBar";
import { ClientDrawers } from "../../features/(client)/drawers/ClientDrawers";

export default function ClientLayout() {
  return (
    <RoleRouteGate role="customer" publicScreens={["c01", "c02", "c03", "c04", "c05", "feedback"]}>
      <View className="flex-1">
        <Stack screenOptions={{ headerShown: false }} />
        <RoleTabBar />
        <ClientDrawers />
      </View>
    </RoleRouteGate>
  );
}
