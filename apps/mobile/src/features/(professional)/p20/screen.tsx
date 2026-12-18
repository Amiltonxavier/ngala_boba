import { colors } from "../../../theme/tokens";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  AppBar,
  Avatar,
  Body,
  Icon,
  DesignScreen,
  Page,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { notificationsApi, providersApi } from "../../../services";
import { useCurrentUser, useAuthActions } from "../../auth/hooks/useAuth";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { unreadCountLabel } from "../../../shared/utils/notifications";
import { useSessionStore } from "../../../store/sessionStore";
import { Skeleton, SkeletonList } from "../../../shared/components/Skeleton";
import { signedOutRoute } from "../../../shared/utils/session";
import { confirmAction } from "../../../shared/utils/confirm";
import { showAlert } from "../../../shared/utils/alert";

export default function ProfessionalPerfilProfissional() {
  const me = useCurrentUser();
  const { signOut } = useAuthActions();
  const email = useSessionStore((state) => state.user?.email);
  const [signingOut, setSigningOut] = useState(false);
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount);
  const providerId = me.data?.providerId ?? null;
  const profile = useQuery({
    queryKey: ["provider", "profile", providerId],
    queryFn: () => providersApi.get(providerId as string),
    enabled: Boolean(providerId),
  });

  const provider = profile.data;
  const categories = provider?.categories.map((item) => item.category.name).join(" · ");

  const handleSignOut = async () => {
    if (signingOut) return;
    if (!(await confirmAction("Terminar a sessão neste dispositivo?", { title: "Terminar sessão", confirmLabel: "Terminar sessão", destructive: false }))) return;
    setSigningOut(true);
    try {
      const { revoked } = await signOut();
      if (!revoked) showAlert("Sessão terminada neste dispositivo", "Não foi possível comunicar com o servidor para revogar a sessão. Verifica a ligação.");
      router.replace(signedOutRoute());
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Perfil profissional" />
      <Page>
        {me.isLoading || profile.isLoading ? (
          <View className="gap-3">
            <Skeleton height={76} width={76} borderRadius={38} />
            <Skeleton height={24} width="60%" />
            <Skeleton height={14} width="40%" />
            <SkeletonList rows={4} />
          </View>
        ) : null}
        {!providerId && !me.isLoading ? (
          <ErrorMessage message="Ainda não existe perfil profissional nesta conta." onRetry={() => void me.refetch()} />
        ) : null}
        {profile.error ? (
          <ErrorMessage message={errorMessage(profile.error, "Não foi possível carregar o teu perfil.")} onRetry={() => void profile.refetch()} />
        ) : null}

        {provider ? (
          <>
            <View className="items-start">
              <View className="flex-row items-center">
                <Avatar name={provider.displayName} size={76} uri={provider.photoUrl} />
                <View className="ml-4 flex-1">
                  <Text className="text-[24px] font-heading text-ink">{provider.displayName}</Text>
                  <Body className="mt-1 text-[13px] text-muted">
                    {[categories, provider.neighborhood].filter(Boolean).join(" · ")}
                  </Body>
                </View>
              </View>
              {provider.isVerified ? (
                <View className="mt-3 flex-row items-center gap-2 rounded-2xl bg-tile px-4 py-2">
                  <Icon name="check" size={16} tint={colors.primary} />
                  <Text className="text-[13px] font-body-medium text-primary">
                    Identidade verificada · Perfil activo
                  </Text>
                </View>
              ) : null}
              {provider.bio ? <Text className="mt-4 text-[15px] leading-[21px] text-muted font-body">{provider.bio}</Text> : null}
            </View>

            <View className="mt-4">
              <RowLink
                title="Notificações"
                subtitle={unread.data === undefined ? "Reservas, propostas e verificação" : unreadCountLabel(unread.data)}
                onPress={() => router.push({ pathname: "/professional/notifications" })}
              />
              <RowLink
                title="Editar apresentação e foto"
                subtitle="Dados, especialidades e zona"
                onPress={() => router.push({ pathname: String(routeFor("P02")), params: { providerId: provider.id } })}
              />
              <RowLink
                title="Configurar deslocação"
                subtitle="Raio, escalões e ponto base"
                onPress={() => router.push("/professional/travel-config")}
              />
              <RowLink
                title="Portefólio"
                subtitle={`${provider.portfolio.length} ${provider.portfolio.length === 1 ? "fotografia" : "fotografias"}`}
                onPress={() => router.push(routeFor("P08"))}
              />
              <RowLink
                title="Verificação e documentos"
                subtitle="Documentos protegidos"
                onPress={() => router.push(routeFor("P03"))}
              />
            </View>

            <Text className="mt-2 text-[13px] text-muted font-body">O teu perfil é mostrado aos clientes tal como o completaste.</Text>
          </>
        ) : null}

        <View className="mt-8 items-center">
          <Pressable accessibilityRole="button" accessibilityLabel="Terminar sessão" onPress={() => void handleSignOut()} disabled={signingOut}>
            <Text className="text-[15px] font-body-bold" style={{ color: colors.error }}>
              {signingOut ? "A terminar sessão…" : "Terminar sessão"}
            </Text>
          </Pressable>
          {email ? <Text className="mt-1 text-[12px] text-muted font-body">{email}</Text> : null}
        </View>
      </Page>
    </DesignScreen>
  );
}
