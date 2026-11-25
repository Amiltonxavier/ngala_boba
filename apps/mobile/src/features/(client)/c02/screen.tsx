import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientComoQueresUsar() {
  return (
    <DesignScreen>
      <AppBar title="Como queres usar?" back onBack={() => router.push(routeFor("C01"))} />
      <Page>
        <Title>O cuidado certo.{"\n"}Do teu lado.</Title>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">
          Escolhe o teu perfil. Podes mudar mais tarde.
        </Text>

        <View className="mt-4">
          <RowLink
            title="Quero encontrar um serviço"
            subtitle="Reservar ou pedir propostas"
            onPress={() => router.push(routeFor("C04"))}
          />
          <RowLink
            title="Sou profissional"
            subtitle="Gerir serviços e clientes"
            onPress={() => router.push(routeFor("C04"))}
          />
          <RowLink
            title="Tenho um estabelecimento"
            subtitle="Gerir equipa, agenda e reservas"
            onPress={() => router.push(routeFor("C04"))}
          />
        </View>

        <Banner className="mt-1">
          Os teus dados estão protegidos. Só partilhamos o necessário para cada serviço.
        </Banner>
        <PrimaryButton
          label="Continuar como cliente"
          className="mt-4"
          onPress={() => router.push(routeFor("C04"))}
        />
      </Page>
    </DesignScreen>
  );
}
