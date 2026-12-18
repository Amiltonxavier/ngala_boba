import { Redirect, usePathname } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSessionStore } from "../../store/sessionStore";
import { colors } from "../../theme/tokens";
import { homeRouteFor, routeFor } from "../constants/design/routes";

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
    return <View className="flex-1 items-center justify-center bg-surface"><ActivityIndicator color={colors.primary} /></View>;
  }

  if (publicScreens.includes(screen)) return children;

  if (!accessToken || !user) {
    return <Redirect href={routeFor("C01")} />;
  }

  if (user.role !== role) {
    const home = homeRouteFor(user.role);
    return <Redirect href={String(home) === pathname ? routeFor("C01") : home} />;
  }

  if (user.role === "provider" && !user.providerIsVerified) {
    return <Redirect href={routeFor("P01")} />;
  }

  if (user.role !== "provider" && !user.isVerified) {
    return <Redirect href={routeFor("C03")} />;
  }

  return children;
}
