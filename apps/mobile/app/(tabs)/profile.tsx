import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Divider, Screen } from "../../src/components/ui";
import { api } from "../../src/lib/api";
import { useAuth } from "../../src/lib/auth-store";
import { enableLocalNotifications } from "../../src/lib/notifications";

interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  isVerified: boolean;
  city: string | null;
  neighborhood: string | null;
}

export default function ProfileScreen() {
  const user = useAuth((state) => state.user);
  const clear = useAuth((state) => state.clear);
  const [pushEnabled, setPushEnabled] = useState(false);
  const profile = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Profile>("/auth/me"),
  });

  useEffect(() => {
    void enableLocalNotifications().then(setPushEnabled).catch(() => setPushEnabled(false));
  }, []);

  return (
    <Screen>
      <View className="px-6 pt-6">
        <Text className="text-[28px] font-bold text-ink">Perfil</Text>
        <Card className="mt-5">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-primary-light">
            <Text className="text-[24px] text-primary">{(profile.data?.fullName ?? user?.fullName ?? "?").slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text className="mt-3 text-[19px] font-bold text-ink">{profile.data?.fullName ?? user?.fullName}</Text>
          <Text className="text-[14px] text-muted">{profile.data?.email ?? user?.email}</Text>
          <View className="mt-3 flex-row gap-2">
            <View className="rounded-full bg-canvas px-3 py-1">
              <Text className="text-[12px] font-semibold text-muted">{profile.data?.role ?? user?.role}</Text>
            </View>
            {profile.data?.isVerified || user?.isVerified ? (
              <View className="rounded-full bg-[#E7F4ED] px-3 py-1">
                <Text className="text-[12px] font-semibold text-success">Verificado</Text>
              </View>
            ) : null}
          </View>
        </Card>

        {profile.data?.phone || profile.data?.city ? (
          <Card>
            <Text className="text-[14px] text-ink">Telemóvel: {profile.data.phone ?? "—"}</Text>
            <Text className="mt-1 text-[14px] text-ink">Cidade: {profile.data.city ?? "—"}</Text>
            <Text className="mt-1 text-[14px] text-ink">Bairro: {profile.data.neighborhood ?? "—"}</Text>
          </Card>
        ) : null}

        <Card>
          <Text className="text-[15px] font-semibold text-ink">Notificações locais</Text>
          <Text className="mt-1 text-[13px] text-muted">
            {pushEnabled ? "Activadas neste dispositivo." : "Activa para ver avisos neste dispositivo."}
          </Text>
          {!pushEnabled ? (
            <Button
              label="Activar"
              variant="outline"
              className="mt-3 min-h-[42px]"
              onPress={() => void enableLocalNotifications().then(setPushEnabled).catch(() => setPushEnabled(false))}
            />
          ) : null}
        </Card>

        {(user?.role === "provider" || user?.role === "organization_admin") ? (
          <Card>
            <Text className="text-[15px] font-semibold text-ink">Finanças</Text>
            <Text className="mt-1 text-[13px] text-muted">Comissões e repasses dos teus serviços.</Text>
            <Button label="Ver painel do profissional" variant="outline" className="mt-3 min-h-[42px]" onPress={() => router.push("/finance")} />
          </Card>
        ) : null}

        <Divider />
        <Pressable onPress={() => void clear().then(() => router.replace("/"))} className="py-4">
          <Text className="text-center text-[15px] font-semibold text-danger">Terminar sessão</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
