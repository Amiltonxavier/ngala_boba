import "../global.css";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuth } from "../src/lib/auth-store";
import { colors } from "../src/design/tokens";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  const ready = useAuth((state) => state.ready);
  const hydrate = useAuth((state) => state.hydrate);
  const [fontsLoaded] = useFonts({
    "DM Sans-Regular": require("../assets/fonts/DMSans-Regular.ttf"),
    "DM Sans-Medium": require("../assets/fonts/DMSans-Medium.ttf"),
    "DM Sans-SemiBold": require("../assets/fonts/DMSans-SemiBold.ttf"),
    "DM Sans-Bold": require("../assets/fonts/DMSans-Bold.ttf"),
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!ready || !fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
          }}
        />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
