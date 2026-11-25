import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalBloquearPeriodo() {
  return (
    <DesignScreen>
      <AppBar title="Bloquear período" back onBack={() => router.push(routeFor("P09"))} />
      <Page>
        <Title>Reserva tempo para ti.</Title>

        <DesignField className="mt-4" label="Data" value="Domingo, 23 nov" />
        <DesignField className="mt-3" label="Período" value="Todo o dia" />
        <View className="mt-4">
          <Segmented items={["Dia inteiro", "Parcial"]} active="Dia inteiro" />
        </View>
        <DesignField className="mt-4" label="Motivo · privado" value="Descanso semanal" />

        <Banner className="mt-4">
          Não existem reservas neste período. O bloqueio impede novas marcações.
        </Banner>

        <PrimaryButton
          label="Bloquear este dia"
          className="mt-4"
          onPress={() => router.push(routeFor("P09"))}
        />
      </Page>
    </DesignScreen>
  );
}
