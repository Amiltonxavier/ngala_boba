import "../global.css";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { colors } from "../src/theme/tokens";
import { AppProviders } from "../src/core/providers/AppProviders";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "DM Sans-Regular": require("../src/assets/fonts/DMSans-Regular.ttf"),
    "DM Sans-Medium": require("../src/assets/fonts/DMSans-Medium.ttf"),
    "DM Sans-SemiBold": require("../src/assets/fonts/DMSans-SemiBold.ttf"),
    "DM Sans-Bold": require("../src/assets/fonts/DMSans-Bold.ttf"),
  });

  if (!fontsLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProviders>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
          }}
        />
      </AppProviders>
    </GestureHandlerRootView>
  );
}
