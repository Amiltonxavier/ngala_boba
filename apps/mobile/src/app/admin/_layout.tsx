import { Stack } from "expo-router";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";

export default function AdminLayout() {
  return <RoleRouteGate role="admin"><Stack screenOptions={{ headerShown: false }} /></RoleRouteGate>;
}
