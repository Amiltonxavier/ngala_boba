import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const rows = [
  { label: "Serviço e material", value: "20.000 Kz" },
  { label: "Deslocação", value: "2.000 Kz" },
  { label: "Taxa da plataforma", value: "1.000 Kz" },
  { label: "Total a pagar", value: "23.000 Kz" },
];

export default function ClientContratarProposta() {
  return (
    <DesignScreen>
      <AppBar title="Contratar proposta" back onBack={() => router.push(routeFor("C23"))} />
      <Page>
        <Title>Proposta de Ana</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Tranças ao domicílio · 23 nov · 09:00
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

        <DesignField
          className="mt-1"
          label="Morada do atendimento · privada"
          value="Rua das Acácias, 12 · Talatona"
        />
        <DesignField className="mt-5" label="Multicaixa Express" value="+244 923 456 789" />

        <Banner className="mt-5">
          A morada só será partilhada com Ana após confirmação. Cancelamento gratuito até 22 nov às
          09:00.
        </Banner>

        <PrimaryButton
          className="mt-5"
          label="Pagar e contratar · 23.000 Kz"
          onPress={() => router.push(routeFor("C46"))}
        />
      </Page>
    </DesignScreen>
  );
}
