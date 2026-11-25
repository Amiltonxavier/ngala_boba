import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReagendarReserva() {
  return (
    <DesignScreen>
      <AppBar title="Reagendar reserva" back onBack={() => router.push(routeFor("C26"))} />
      <Page>
        <Title>Um novo horário.</Title>
        <Banner className="mt-4">
          Reserva NB-2048 · O horário actual mantém-se até confirmares a alteração.
        </Banner>

        <View className="mt-4">
          <RowLink
            title="Horário actual"
            subtitle="Sábado, 21 nov · 10:00–12:30"
            onPress={() => router.push(routeFor("C26"))}
          />
          <RowLink
            title="Ana Manuel"
            subtitle="Estúdio Raiz · Talatona"
            onPress={() => router.push(routeFor("C12"))}
          />
        </View>

        <DesignField label="Nova data" placeholder="Seleccionar data" />
        <DesignField className="mt-3" label="Novo horário" placeholder="Seleccionar horário" />

        <Banner className="mt-4" tone="warm">
          Alteração sem custos. O valor pago de 19.000 Kz mantém-se.
        </Banner>

        <PrimaryButton
          label="Confirmar novo horário"
          className="mt-4"
          onPress={() => router.push(routeFor("C52"))}
        />
        <SecondaryButton
          label="Manter horário actual"
          className="mt-3"
          onPress={() => router.push(routeFor("C26"))}
        />
      </Page>
    </DesignScreen>
  );
}
