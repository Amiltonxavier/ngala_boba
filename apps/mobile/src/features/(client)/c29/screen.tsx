import { router } from "expo-router";
import { Text, View } from "react-native";
import { AppBar, Avatar, Body, Card, DesignScreen, Page, RowLink, Title } from "../../../shared/components/design";
import { SignOutButton } from "../../../shared/components/SignOutButton";
import { ErrorMessage } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { firstName } from "../../../shared/utils/profile";
import { routeFor, profileLocationRoute } from "../../../shared/constants/design/routes";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useSessionStore } from "../../../store/sessionStore";

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-2">
      <Text className="text-[13px] text-muted font-body">{label}</Text>
      <Text className="ml-4 flex-1 text-right text-[15px] text-ink font-body" numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export default function ClientOMeuPerfil() {
  const sessionUser = useSessionStore((state) => state.user);
  const hasSession = useSessionStore((state) => Boolean(state.accessToken));
  const profile = useCurrentUser();
  const user = profile.data;
  const name = user?.fullName ?? sessionUser?.fullName ?? "";
  const email = user?.email ?? sessionUser?.email ?? "";
  const pendingProfile = hasSession && !user && profile.isLoading;

  return (
    <DesignScreen>
      <AppBar title="O meu perfil" />
      <Page>
        <View className="flex-row items-center">
          <Avatar name={name || "?"} size={64} uri={user?.avatarUrl ?? null} />
          <View className="ml-4 flex-1">
            <Title>{name ? `Olá, ${firstName(name)}.` : "Olá."}</Title>
            <Body className="mt-1 text-muted">{pendingProfile ? "A carregar o perfil…" : email}</Body>
          </View>
        </View>

        {hasSession && !user && !pendingProfile ? (
          <ErrorMessage
            message={errorMessage(profile.error, "Não foi possível carregar o teu perfil.")}
            onRetry={() => void profile.refetch()}
          />
        ) : null}

        <Card className="mt-6">
          <ProfileField label="Telefone" value={user?.phone ?? "Por preencher"} />
          <ProfileField label="Cidade" value={user?.city ?? "Por preencher"} />
          <ProfileField label="Bairro ou zona" value={user?.neighborhood ?? "Por preencher"} />
        </Card>

        <RowLink
          title="Editar perfil"
          subtitle="Nome, contacto e localização"
          onPress={() => router.push(routeFor("C41"))}
        />

        <View className="mt-2">
          <RowLink
            title="Notificações"
            subtitle="Novidades sobre os teus serviços"
            onPress={() => router.push(routeFor("C28"))}
          />
          <RowLink
            title="Localização"
            subtitle="Zona usada na pesquisa"
            onPress={() => router.push(profileLocationRoute)}
          />
        </View>

        <SignOutButton className="mt-6" confirm />
      </Page>
    </DesignScreen>
  );
}
