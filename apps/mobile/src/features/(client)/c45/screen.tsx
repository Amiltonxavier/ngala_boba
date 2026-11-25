import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Icon,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPropostaContratada() {
  return (
    <DesignScreen>
      <AppBar title="Proposta contratada" back onBack={() => router.push(routeFor("C22"))} />
      <Page>
        <Icon name="check" tint="#255C4D" />
        <Title className="mt-5">Ana vai até ti.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Proposta aceite e pagamento confirmado.
        </Text>

        <Banner className="mt-5">✓ Confirmada · NB-2051</Banner>

        <View className="mt-5">
          <Card className="rounded-[16px]">
            <Text className="text-[17px] font-bold text-ink">Tranças ao domicílio</Text>
            <Text className="mt-2 text-[13px] text-muted">23 nov · 09:00–11:30 · Ana Manuel</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">Pago · 23.000 Kz</Text>
          </Card>
        </View>

        <View className="mt-1">
          <RowLink title="Morada partilhada com Ana" subtitle="Rua das Acácias, 12 · Talatona" />
        </View>

        <PrimaryButton
          className="mt-1"
          label="Ver detalhes desta reserva"
          onPress={() => router.push(routeFor("C54"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Voltar aos pedidos"
          onPress={() => router.push(routeFor("C22"))}
        />
      </Page>
    </DesignScreen>
  );
}
