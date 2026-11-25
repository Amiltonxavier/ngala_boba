import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservaCancelada() {
  return (
    <DesignScreen>
      <AppBar title="Reserva cancelada" back onBack={() => router.push(routeFor("C59"))} />
      <Page>
        <Icon name="check" tint="#255C4D" />
        <Title className="mt-5">Reserva cancelada.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Ana foi informada. Esperamos ver-te em breve.
        </Text>

        <Banner className="mt-5">Reembolso em processamento · 19.000 Kz</Banner>

        <View className="mt-5">
          <RowLink
            title="Multicaixa Express"
            subtitle="Devolução em até 5 dias úteis"
          />
        </View>

        <PrimaryButton
          className="mt-1"
          label="Ver histórico"
          onPress={() => router.push(routeFor("C58"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Encontrar outro serviço"
          onPress={() => router.push(routeFor("C10"))}
        />
      </Page>
    </DesignScreen>
  );
}
