import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  DesignScreen,
  Page,
  RowLink,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function AdminModeracaoEDenuncias() {
  return (
    <DesignScreen tabBar={<TabBar active="A06" />}>
      <AppBar title="Moderação e denúncias" />
      <Page>
        <Title>Uma comunidade segura.</Title>

        <View className="mt-4">
          <Segmented items={["Em análise", "Resolvidas"]} active="Em análise" />
        </View>

        <View className="mt-4">
          <RowLink
            title="DN-082 · Pedido de pagamento externo"
            subtitle="Mensagem denunciada · Prioridade alta"
            onPress={() => router.push(routeFor("A12"))}
          />
          <RowLink
            title="DN-081 · Conteúdo inadequado"
            subtitle="Imagem de portefólio · Prioridade média"
            onPress={() => router.push(routeFor("A12"))}
          />
          <RowLink
            title="DN-080 · Informação incorrecta"
            subtitle="Preço de serviço · Prioridade normal"
            onPress={() => router.push(routeFor("A12"))}
          />
        </View>

        <RowLink
          title="Gestão de utilizadores"
          subtitle="Perfis envolvidos nas denúncias"
          onPress={() => router.push(routeFor("A02"))}
        />
        <RowLink
          title="Relatórios de moderação"
          subtitle="Casos abertos e resolvidos"
          onPress={() => router.push(routeFor("A11"))}
        />
      </Page>
    </DesignScreen>
  );
}
