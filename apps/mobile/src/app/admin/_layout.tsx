import { Stack } from "expo-router";
import { View } from "react-native";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";
import { RoleTabBar } from "../../shared/components/RoleTabBar";

export default function AdminLayout() {
  return (
    <RoleRouteGate role="admin">
      <View className="flex-1">
        <Stack screenOptions={{ headerShown: false }} />
        <RoleTabBar />
      </View>
    </RoleRouteGate>
  );
}
