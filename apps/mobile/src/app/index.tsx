import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { useSessionStore } from "../store/sessionStore";
import { homeRouteFor } from "../shared/constants/design/routes";
import { colors } from "../theme/tokens";

export default function Index() {
  const isReady = useSessionStore((state) => state.isReady);
  const accessToken = useSessionStore((state) => state.accessToken);
  const user = useSessionStore((state) => state.user);

  if (!isReady) {
    return <View className="flex-1 items-center justify-center bg-surface">
      <ActivityIndicator color={colors.primary} />
    </View>;
  }

  return <Redirect href={homeRouteFor(accessToken ? user?.role : null)} />;
}
