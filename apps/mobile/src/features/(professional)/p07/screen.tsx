import { router } from "expo-router";
import { View } from "react-native";
import {
  AppBar,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ProfessionalEditarServico() {
  return (
    <DesignScreen>
      <AppBar title="Editar serviço" back onBack={() => router.push(routeFor("P06"))} />
      <Page>
        <Title>Cada detalhe conta.</Title>

        <DesignField className="mt-4" label="Nome do serviço" value="Tranças box braids" />
        <DesignField className="mt-3" label="Preço final · Kz" value="18.000" />
        <DesignField className="mt-3" label="Duração do serviço" value="2 h 30 min" />
        <DesignField
          className="mt-3"
          label="O que está incluído"
          value="Preparação, material e finalização."
        />

        <View className="mt-4">
          <Segmented items={["Activo", "Pausado"]} active="Activo" />
        </View>

        <PrimaryButton
          label="Guardar serviço"
          className="mt-4"
          onPress={() => router.push(routeFor("P06"))}
        />
      </Page>
    </DesignScreen>
  );
}
