import "../../global.css";
import { ActivityIndicator, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { colors } from "../theme/tokens";
import { AppProviders } from "../core/providers/AppProviders";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "DM Sans-Regular": require("../assets/fonts/DMSans-Regular.ttf"),
    "DM Sans-Medium": require("../assets/fonts/DMSans-Medium.ttf"),
    "DM Sans-SemiBold": require("../assets/fonts/DMSans-SemiBold.ttf"),
    "DM Sans-Bold": require("../assets/fonts/DMSans-Bold.ttf"),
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
