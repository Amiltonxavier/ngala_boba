import { Platform } from "react-native";
import Constants from "expo-constants";
import { resolveApiBaseUrl } from "./apiUrl";

// Expo may inject the variable as an empty string (for example from a blank
// local .env). The resolver treats that as unset, keeps a usable local default
// in development and fails explicitly in a build without configuration.
const apiBase = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.extra?.apiUrl,
  __DEV__,
  Platform.OS,
);

export const environment = {
  apiUrl: apiBase.apiUrl,
  apiUrlError: apiBase.error,
  appName: Constants.expoConfig?.name ?? "ngala boba",
  isDevelopment: __DEV__,
} as const;
