import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessCatalogoDeServicos() {
  return (
    <DesignScreen tabBar={<TabBar active="E03" />}>
      <AppBar title="Catálogo de serviços" back onBack={() => router.push(routeFor("E03"))} />
      <Page>
        <Title>Serviços bem definidos.</Title>
        <Body className="mt-3 text-muted">
          Preços e duração claros para clientes e para a equipa.
        </Body>

        <View className="mt-4">
          <Card onPress={() => undefined}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">Ana Manuel · No salão</Text>
            <Text className="mt-2 text-[15px] font-semibold text-primary">18.000 Kz</Text>
          </Card>
        </View>

        <DesignField className="mt-2" label="Preço do serviço · Kz" value="18.000" />
        <DesignField className="mt-3" label="Duração" value="2 h 30 min" />
        <DesignField className="mt-3" label="Profissional associado" value="Ana Manuel" />

        <PrimaryButton
          label="Guardar catálogo"
          className="mt-4"
          onPress={() => router.push(routeFor("E03"))}
        />
      </Page>
    </DesignScreen>
  );
}
