import { Stack } from "expo-router";
import { RoleRouteGate } from "../../shared/components/RoleRouteGate";

export default function ProfessionalLayout() {
  return <RoleRouteGate role="provider" publicScreens={["p01", "p02", "p03", "p04"]}><Stack screenOptions={{ headerShown: false }} /></RoleRouteGate>;
}
