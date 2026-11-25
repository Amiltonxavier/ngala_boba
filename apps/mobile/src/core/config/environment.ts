import Constants from "expo-constants";
import { validateApiBaseUrl } from "./apiUrl";

// Expo may inject the variable as an empty string (for example from a blank
// local .env). Treat that the same as an unset value and keep a usable local
// API default so importing the app configuration never crashes at startup.
const configuredUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  String(Constants.expoConfig?.extra?.apiUrl ?? "").trim() ||
  "http://localhost:3000/api/v1";

export const environment = {
  apiUrl: configuredUrl.replace(/\/$/, ""),
  apiUrlError: validateApiBaseUrl(configuredUrl),
  appName: Constants.expoConfig?.name ?? "ngala boba",
  isDevelopment: __DEV__,
} as const;
