import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientCodigoInvalido() {
  return (
    <DesignScreen>
      <AppBar title="Código inválido" back onBack={() => router.push(routeFor("C03"))} />
      <Page>
        <Title>Vamos tentar outra vez.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          O código introduzido está incorrecto ou expirou.
        </Text>

        <DesignField className="mt-5" label="Código de verificação" value="4   8   2   9   1   0" />
        <Text className="mt-5 text-[13px] font-medium text-danger">
          Código inválido. Confirma os 6 dígitos.
        </Text>

        <PrimaryButton
          className="mt-5"
          label="Confirmar novo código"
          onPress={() => router.push(routeFor("C06"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Enviar outro código"
          onPress={() => router.push(routeFor("C05"))}
        />

        <View className="mt-5">
          <RowLink
            title="E-mail incorrecto?"
            subtitle="Alterar joana@email.com"
            onPress={() => router.push(routeFor("C03"))}
          />
        </View>
      </Page>
    </DesignScreen>
  );
}
