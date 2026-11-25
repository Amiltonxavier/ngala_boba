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

export default function ProfessionalConfigurarPerfil() {
  return (
    <DesignScreen>
      <AppBar title="Configurar perfil" back onBack={() => router.push(routeFor("P01"))} />
      <Page>
        <Title>Apresenta o teu trabalho.</Title>

        <DesignField className="mt-4" label="Nome profissional" value="Ana Manuel" />
        <DesignField
          className="mt-3"
          label="Especialidade"
          value="Cabelo natural e tranças"
        />
        <DesignField
          className="mt-3"
          label="Zona de atendimento"
          value="Talatona, Luanda"
        />
        <DesignField
          className="mt-3"
          label="Apresentação"
          value="Cabeleireira com 6 anos de experiência."
        />

        <View className="mt-4">
          <Segmented items={["No salão", "Ao domicílio"]} active="No salão" />
        </View>

        <PrimaryButton
          label="Continuar para verificação"
          className="mt-4"
          onPress={() => router.push(routeFor("P03"))}
        />
      </Page>
    </DesignScreen>
  );
}
