import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Card,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientAindaSemPropostas() {
  return (
    <DesignScreen>
      <AppBar title="Ainda sem propostas" back onBack={() => router.push(routeFor("C22"))} />
      <Page>
        <Icon name="grid" tint="#255C4D" />
        <Title className="mt-4">O teu pedido já está no ar.</Title>
        <Text className="mt-4 text-[15px] leading-[21px] text-muted">
          Os profissionais da tua zona foram notificados. Avisamos-te quando chegar uma proposta.
        </Text>

        <View className="mt-4">
          <Card>
            <Text className="text-[17px] font-bold text-ink">Tranças ao domicílio</Text>
            <Text className="mt-2 text-[13px] text-muted">Talatona · 23 nov · Manhã</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">A aguardar propostas</Text>
          </Card>
        </View>

        <PrimaryButton
          label="Actualizar propostas"
          onPress={() => router.push(routeFor("C22"))}
        />
        <SecondaryButton
          label="Ver o meu pedido"
          className="mt-1"
          onPress={() => router.push(routeFor("C21"))}
        />
      </Page>
    </DesignScreen>
  );
}
