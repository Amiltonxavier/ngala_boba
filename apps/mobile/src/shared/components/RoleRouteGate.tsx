import { Redirect, usePathname } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSessionStore } from "../../store/sessionStore";
import { colors } from "../../theme/tokens";

type RouteRole = "customer" | "provider" | "admin";

export function RoleRouteGate({
  role,
  publicScreens = [],
  children,
}: {
  role: RouteRole;
  publicScreens?: string[];
  children: ReactNode;
}) {
  const isReady = useSessionStore((state) => state.isReady);
  const user = useSessionStore((state) => state.user);
  const accessToken = useSessionStore((state) => state.accessToken);
  const pathname = usePathname();
  const screen = pathname.split("/")[2]?.toLowerCase() ?? "";

  if (!isReady) {
    return <View className="flex-1 items-center justify-center bg-canvas"><ActivityIndicator color={colors.primary} /></View>;
  }

  if (publicScreens.includes(screen)) return children;

  if (!accessToken || user?.role !== role || !user.isVerified) {
    return <Redirect href="/client/c03" />;
  }

  return children;
}
