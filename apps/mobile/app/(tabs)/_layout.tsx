import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../src/lib/auth-store";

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
        tabBarActiveTintColor: "#B8472B",
        tabBarInactiveTintColor: "#8C8279",
        tabBarStyle: { height: 62, paddingBottom: 6, borderTopColor: "#E7DED6" },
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
