import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../src/lib/auth-store";
import { colors } from "../../src/design/tokens";

const tabs = [
  { name: "index", title: "Explorar", icon: "⌕" },
  { name: "requests", title: "Pedidos", icon: "✎" },
  { name: "bookings", title: "Reservas", icon: "▤" },
  { name: "notifications", title: "Avisos", icon: "◇" },
  { name: "profile", title: "Perfil", icon: "◉" },
] as const;

export default function TabsLayout() {
  const token = useAuth((state) => state.token);
  if (!token) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { height: 62, paddingBottom: 6, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              <Text style={{ color, fontSize: size + 2, lineHeight: size + 4 }}>{tab.icon}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
