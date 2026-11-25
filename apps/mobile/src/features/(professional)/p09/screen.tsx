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

export default function ProfessionalDisponibilidade() {
  return (
    <DesignScreen tabBar={<TabBar active="P14" />}>
      <AppBar title="Disponibilidade" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        <Title>A tua agenda, as tuas regras.</Title>

        <DesignField className="mt-4" label="Dias de trabalho" value="Segunda a sábado" />
        <DesignField className="mt-3" label="Horário de atendimento" value="08:00–19:00" />
        <DesignField className="mt-3" label="Intervalo entre serviços" value="30 min" />

        <View className="mt-4">
          <RowLink
            title="Bloquear um período"
            subtitle="Reserva tempo para ti"
            onPress={() => router.push(routeFor("P22"))}
          />
        </View>

        <Banner>
          As reservas confirmadas nunca são removidas ao alterar a disponibilidade.
        </Banner>

        <PrimaryButton
          label="Guardar disponibilidade"
          className="mt-4"
          onPress={() => router.push(routeFor("P14"))}
        />
      </Page>
    </DesignScreen>
  );
}
