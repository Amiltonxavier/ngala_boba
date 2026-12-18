import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSessionStore } from "../../store/sessionStore";
import { colors } from "../../theme/tokens";
import { initializeApp } from "../initialization";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  const isReady = useSessionStore((state) => state.isReady);
  const [initializationFailed, setInitializationFailed] = useState(false);

  useEffect(() => {
    void initializeApp().catch(() => setInitializationFailed(true));
  }, []);

  if (!isReady && !initializationFailed) {
    return <View className="flex-1 items-center justify-center bg-surface"><ActivityIndicator color={colors.primary} /></View>;
  }
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
