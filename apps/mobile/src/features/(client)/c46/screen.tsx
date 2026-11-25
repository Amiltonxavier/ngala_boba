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
  { label: "Proposta de Ana", value: "23.000 Kz" },
  { label: "Estado", value: "A aguardar" },
];

export default function ClientConfirmarContratacao() {
  return (
    <DesignScreen>
      <AppBar
        title="Confirmar contratação"
        back
        onBack={() => router.push(routeFor("C43"))}
      />
      <Page>
        <Title>Só falta confirmar.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Autoriza o pedido de pagamento no Multicaixa Express.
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
          Inclui material, deslocação e taxa. A morada mantém-se privada até a contratação estar
          confirmada.
        </Banner>

        <PrimaryButton
          className="mt-5"
          label="Verificar pagamento"
          onPress={() => router.push(routeFor("C45"))}
        />
        <SecondaryButton
          className="mt-5"
          label="Voltar à proposta"
          onPress={() => router.push(routeFor("C43"))}
        />
      </Page>
    </DesignScreen>
  );
}
