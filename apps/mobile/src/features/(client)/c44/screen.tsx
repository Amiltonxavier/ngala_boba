import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const rows = [
  { label: "A pagar", value: "19.000 Kz" },
  { label: "Estado", value: "A aguardar" },
];

export default function ClientConfirmarNoMulticaixa() {
  return (
    <DesignScreen>
      <AppBar
        title="Confirmar no Multicaixa"
        back
        onBack={() => router.push(routeFor("C17"))}
      />
      <Page>
        <Title>Confirma no teu telemóvel.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Enviámos um pedido de pagamento para o número terminado em 6789.
        </Text>

        <View className="mt-5">
          <Card className="rounded-[16px]">
            <View className="gap-[14px]">
              {rows.map((row) => (
                <View key={row.label} className="flex-row items-center justify-between">
                  <Text className="text-[14px] text-muted">{row.label}</Text>
                  <Text className="text-[15px] font-bold text-ink">{row.value}</Text>
                </View>
              ))}
            </View>
          </Card>
        </View>

        <Banner className="mt-1">
          1. Abre o Multicaixa Express.{"\n"}2. Confirma o valor de 19.000 Kz.{"\n"}3. Autoriza o
          pagamento nessa aplicação.
        </Banner>

        <Text className="mt-5 text-[13px] text-muted">
          O PIN é introduzido apenas no Multicaixa Express.
        </Text>

        <PrimaryButton
          className="mt-5"
          label="Verificar pagamento"
          onPress={() => router.push(routeFor("C18"))}
        />
        <SecondaryButton
          className="mt-5"
          label="O pagamento não funcionou"
          onPress={() => router.push(routeFor("C40"))}
        />
      </Page>
    </DesignScreen>
  );
}
