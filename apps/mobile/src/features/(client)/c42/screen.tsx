import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAjudaEApoio() {
  return (
    <DesignScreen>
      <AppBar title="Ajuda e apoio" back onBack={() => router.push(routeFor("C29"))} />
      <Page>
        <Title>Estou aqui para ajudar.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Encontra uma resposta ou fala connosco.
        </Text>

        <View className="mt-5">
          <RowLink
            title="Reservas e cancelamentos"
            subtitle="Alterações, prazos e reembolsos"
            onPress={() => router.push(routeFor("C26"))}
          />
          <RowLink
            title="Pagamentos"
            subtitle="Não partilhes o teu PIN com ninguém"
            onPress={() => router.push(routeFor("C39"))}
          />
          <RowLink title="Segurança e privacidade" subtitle="A tua morada só após contratação" />
        </View>

        <DesignField className="mt-1" label="Descreve o que aconteceu" placeholder="Como podemos ajudar?" />

        <PrimaryButton
          className="mt-5"
          label="Enviar pedido de apoio"
          onPress={() => router.push(routeFor("C53"))}
        />

        <Text className="mt-5 text-[12px] leading-[17px] text-muted">
          Para situações de perigo imediato, contacta os serviços de emergência locais.
        </Text>
      </Page>
    </DesignScreen>
  );
}
