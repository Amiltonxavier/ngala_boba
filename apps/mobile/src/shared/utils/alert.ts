import { Alert, Platform } from "react-native";

/** Informational message with the platform dialog (React Native Web has no `Alert`). */
export function showAlert(title: string, message: string) {
  if (Platform.OS === "web") {
    const alert = globalThis.alert;
    if (typeof alert === "function") alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
