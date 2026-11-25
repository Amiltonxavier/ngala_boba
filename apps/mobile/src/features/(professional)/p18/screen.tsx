import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const summary: [string, string][] = [
  ["Montante", "30.000 Kz"],
  ["Taxa de levantamento", "0 Kz"],
  ["Recebes", "30.000 Kz"],
];

export default function ProfessionalLevantarSaldo() {
  return (
    <DesignScreen>
      <AppBar title="Levantar saldo" back onBack={() => router.push(routeFor("P17"))} />
      <Page>
        <Title>O teu saldo, na tua conta.</Title>
        <Text className="mt-2 text-[15px] font-semibold text-primary">
          Disponível: 30.000 Kz
        </Text>

        <DesignField className="mt-4" label="Valor a levantar · Kz" value="30.000" />
        <DesignField
          className="mt-3"
          label="Conta de destino · IBAN"
          value="AO06 •••• •••• •••• 1248"
        />

        <View className="mt-4 rounded-[16px] bg-surface p-4">
          {summary.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[6px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <Banner className="mt-4">
          Confirma os dados. A transferência pode demorar até 2 dias úteis.
        </Banner>

        <PrimaryButton
          label="Confirmar levantamento"
          className="mt-4"
          onPress={() => router.push(routeFor("P23"))}
        />
      </Page>
    </DesignScreen>
  );
}
