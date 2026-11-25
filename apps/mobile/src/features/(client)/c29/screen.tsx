import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Avatar,
  Body,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientOMeuPerfil() {
  return (
    <DesignScreen tabBar={<TabBar active="C29" />}>
      <AppBar title="O meu perfil" />
      <Page>
        <View className="flex-row items-center">
          <Avatar name="Joana" size={64} />
          <View className="ml-4 flex-1">
            <Title>Olá, Joana.</Title>
            <Body className="mt-1 text-muted">joana@email.com</Body>
          </View>
        </View>

        <RowLink
          title="Editar perfil"
          subtitle="Nome, contacto e localização"
          onPress={() => router.push(routeFor("C41"))}
        />

        <View className="mt-2">
          <RowLink
            title="Os meus favoritos"
            subtitle="Profissionais e espaços guardados"
            onPress={() => router.push(routeFor("C27"))}
          />
          <RowLink
            title="Pagamentos e comprovativos"
            subtitle="Consulta os teus movimentos"
            onPress={() => router.push(routeFor("C39"))}
          />
          <RowLink
            title="Notificações"
            subtitle="Novidades sobre os teus serviços"
            onPress={() => router.push(routeFor("C28"))}
          />
          <RowLink
            title="Definições e privacidade"
            subtitle="Preferências e segurança"
            onPress={() => router.push(routeFor("C30"))}
          />
          <RowLink
            title="Ajuda e apoio"
            subtitle="Estamos aqui para ajudar"
            onPress={() => router.push(routeFor("C42"))}
          />
        </View>

        <Text className="mt-2 text-[12px] leading-[18px] text-muted">
          Os teus dados e comunicações ficam protegidos na aplicação.
        </Text>
      </Page>
    </DesignScreen>
  );
}
