import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const rows = [
  { label: "Serviço", value: "18.000 Kz" },
  { label: "Taxa da plataforma", value: "1.000 Kz" },
  { label: "Total pago", value: "19.000 Kz" },
];

export default function ClientComprovativo() {
  return (
    <DesignScreen>
      <AppBar title="Comprovativo" back onBack={() => router.push(routeFor("C26"))} />
      <Page>
        <Title>Pagamento recebido.</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Reserva NB-2048 · 19 nov 2026
        </Text>

        <Banner className="mt-5">✓ Pago · Multicaixa Express</Banner>

        <View className="mt-5">
          <Card className="rounded-[16px]">
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">Ana Manuel · 21 nov · 10:00</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">Estúdio Raiz</Text>
          </Card>
        </View>

        <View className="mt-1">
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

        <Text className="mt-1 text-[13px] leading-[18px] text-muted">
          Titular: Joana António{"\n"}Referência de pagamento: PG-2048{"\n"}Os valores incluem os
          custos apresentados.
        </Text>

        <PrimaryButton
          className="mt-5"
          label="Voltar à reserva"
          onPress={() => router.push(routeFor("C26"))}
        />
      </Page>
    </DesignScreen>
  );
}
