import { Alert, Platform } from "react-native";

/**
 * Asks before a destructive action. Web uses the browser dialog because
 * React Native Web does not implement `Alert`; native uses the system alert.
 */
export function confirmAction(
  message: string,
  options: { title?: string; confirmLabel?: string; destructive?: boolean } = {},
): Promise<boolean> {
  const { title = "Confirmar", confirmLabel = "Remover", destructive = true } = options;
  if (Platform.OS === "web") {
    const confirm = globalThis.confirm;
    return Promise.resolve(typeof confirm === "function" ? confirm(message) : true);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
