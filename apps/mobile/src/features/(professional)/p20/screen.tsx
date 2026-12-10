import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Avatar,
  Banner,
  Body,
  Icon,
  DesignScreen,
  Page,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { SignOutButton } from "../../../shared/components/SignOutButton";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { notificationsApi, providersApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { errorMessage } from "../../../shared/utils/errors";
import { unreadCountLabel } from "../../../shared/utils/notifications";

/**
 * P20 — Perfil profissional.
 *
 * A acção de terminar sessão fica FORA do bloco do perfil: o critério a exige
 * também quando a conta ainda não tem `providerId` (apenas o `ErrorMessage`
 * aparece nesse caso). É o mesmo componente partilhado de C30/A01.
 */
export default function ProfessionalPerfilProfissional() {
  const me = useCurrentUser();
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount);
  const providerId = me.data?.providerId ?? null;
  const profile = useQuery({
    queryKey: ["provider", "profile", providerId],
    queryFn: () => providersApi.get(providerId as string),
    enabled: Boolean(providerId),
  });

  const provider = profile.data;
  const categories = provider?.categories.map((item) => item.category.name).join(" · ");

  return (
    <DesignScreen>
      <AppBar title="Perfil profissional" />
      <Page>
        {me.isLoading || profile.isLoading ? <ActivityIndicator /> : null}
        {!me.isLoading ? <SignOutButton className="mt-4" /> : null}
        {!providerId && !me.isLoading ? (
          <ErrorMessage
            message="Ainda não existe perfil profissional nesta conta."
            onRetry={() => void me.refetch()}
          />
        ) : null}

        {profile.error ? (
          <ErrorMessage
            message={errorMessage(profile.error, "Não foi possível carregar o teu perfil.")}
            onRetry={() => void profile.refetch()}
          />
        ) : null}

        {provider ? (
          <>
            <View className="flex-row items-center">
              <Avatar name={provider.displayName} size={64} uri={provider.photoUrl} />
              <View className="ml-4 flex-1">
                <Title>{provider.displayName}</Title>
                <Body className="mt-1 text-muted">
                  {[categories, provider.neighborhood].filter(Boolean).join(" · ")}
                </Body>
              </View>
            </View>

            <View className="mt-4 flex-row items-center gap-2 rounded-[14px] bg-soft p-4">
              <Icon name="check" size={16} tint="#246247" />
              <Text className="text-[13px] leading-[18px] font-medium text-primary">Identidade verificada · Perfil activo em {provider.neighborhood}</Text>
            </View>

            <Text className="mt-4 text-[14px] leading-[21px] text-ink">{provider.bio}</Text>

            <RowLink
              className="mt-4"
              title="Notificações"
              subtitle={
                unread.data === undefined
                  ? "Reservas, propostas e verificação"
                  : unreadCountLabel(unread.data)
              }
              onPress={() => router.push({ pathname: "/professional/notifications" })}
            />
            <RowLink
              title="Editar apresentação e foto"
              subtitle="Dados, especialidades e zona"
              onPress={() =>
                router.push({
                  pathname: String(routeFor("P02")),
                  params: { providerId: provider.id },
                })
              }
            />
            <RowLink
              title="Serviços e preços"
              subtitle={`${provider.services.length} ${provider.services.length === 1 ? "serviço activo" : "serviços activos"}`}
              onPress={() => router.push(routeFor("P06"))}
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
            <Text className="mt-2 text-[12px] leading-[18px] text-muted">
              O teu perfil é mostrado aos clientes tal como o completaste.
            </Text>
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
