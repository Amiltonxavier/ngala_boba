import { Text } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAindaSemReservas() {
  return (
    <DesignScreen>
      <AppBar title="Ainda sem reservas" back onBack={() => router.push(routeFor("C07"))} />
      <Page>
        <Icon name="calendar" tint="#255C4D" />
        <Title className="mt-4">
          O teu primeiro cuidado{"\n"}está à tua espera.
        </Title>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">
          Quando reservares um serviço, encontras aqui a data, o profissional e o estado do
          pagamento.
        </Text>
        <PrimaryButton
          label="Encontrar um serviço"
          className="mt-4"
          onPress={() => router.push(routeFor("C10"))}
        />
      </Page>
    </DesignScreen>
  );
}
