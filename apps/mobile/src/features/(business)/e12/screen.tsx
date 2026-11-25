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
  TabBar,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function BusinessDisponibilidadeDaEquipa() {
  return (
    <DesignScreen tabBar={<TabBar active="E07" />}>
      <AppBar
        title="Disponibilidade da equipa"
        back
        onBack={() => router.push(routeFor("E07"))}
      />
      <Page>
        <Title>Horários sem conflitos.</Title>

        <DesignField className="mt-5" label="Profissional" value="Ana Manuel" />
        <DesignField className="mt-3" label="Dias de trabalho" value="Segunda a sábado" />
        <DesignField className="mt-3" label="Horário no espaço" value="08:00–18:00" />
        <DesignField className="mt-3" label="Folga semanal" value="Domingo · Sem reservas" />

        <View className="mt-4">
          <RowLink
            title="Bloquear um período"
            subtitle="Reserva tempo para a equipa"
            onPress={() => router.push(routeFor("E07"))}
          />
        </View>

        <Banner className="mt-2">
          Uma alteração só afecta horários livres. As reservas existentes são preservadas.
        </Banner>

        <PrimaryButton
          label="Guardar horários"
          className="mt-4"
          onPress={() => router.push(routeFor("E04"))}
        />
      </Page>
    </DesignScreen>
  );
}
