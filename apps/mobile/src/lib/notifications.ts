import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

// expo-notifications does not support push tokens or notification handling on web.
const supported = Platform.OS !== "web";

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Local display only; the API does not yet register device push tokens. */
export async function enableLocalNotifications(): Promise<boolean> {
  if (!supported) return false;
  try {
    const permission = await Notifications.requestPermissionsAsync();
    return permission.granted;
  } catch {
    return false;
  }
}
