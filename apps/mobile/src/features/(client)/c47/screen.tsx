import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  RowLink,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientMensagens() {
  return (
    <DesignScreen tabBar={<TabBar active="C47" />}>
      <AppBar title="Mensagens" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <Title>Conversas que cuidam.</Title>

        <RowLink
          title="Ana Manuel"
          subtitle="Precisas de levar o cabelo lavado. · 09:34"
          onPress={() => router.push(routeFor("C24"))}
        />
        <RowLink
          title="Apoio Ngala boba"
          subtitle="Estamos aqui para ajudar."
          onPress={() => router.push(routeFor("C42"))}
        />

        <Banner className="mt-1">
          Faz pagamentos apenas na aplicação. Evita enviar dados bancários ou o teu PIN pelo chat.
        </Banner>
      </Page>
    </DesignScreen>
  );
}
