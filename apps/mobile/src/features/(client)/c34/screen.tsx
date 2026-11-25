import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientSemResultados() {
  return (
    <DesignScreen tabBar={<TabBar active="C07" />}>
      <AppBar title="Sem resultados" back onBack={() => router.push(routeFor("C08"))} />
      <Page>
        <Icon name="search" tint="#255C4D" />
        <Title className="mt-5">Vamos alargar a procura?</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Não encontrámos serviços com estes filtros em Talatona.
        </Text>

        <PrimaryButton
          className="mt-5"
          label="Alterar filtros"
          onPress={() => router.push(routeFor("C33"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Procurar noutra zona"
          onPress={() => router.push(routeFor("C06"))}
        />

        <View className="mt-5">
          <RowLink
            title="Faz um pedido à tua medida"
            subtitle="Os profissionais enviam-te propostas"
            onPress={() => router.push(routeFor("C19"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
