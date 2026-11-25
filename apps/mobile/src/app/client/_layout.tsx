import { Stack } from "expo-router";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";

export default function ClientLayout() {
  return <RoleRouteGate role="customer" publicScreens={["c01", "c02", "c03", "c04", "c05", "feedback"]}><Stack screenOptions={{ headerShown: false }} /></RoleRouteGate>;
}
