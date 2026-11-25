import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Body,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SuccessMark,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const details: [string, string][] = [
  ["Montante", "30.000 Kz"],
  ["Estado", "Em processamento"],
  ["Destino", "IBAN •••• 1248"],
];

export default function ProfessionalLevantamentoSolicitado() {
  return (
    <DesignScreen>
      <AppBar title="Levantamento solicitado" />
      <Page>
        <SuccessMark />
        <Title className="mt-4">Está a caminho.</Title>
        <Body className="mt-3 text-muted">Recebemos o teu pedido de levantamento.</Body>

        <Card className="mt-5">
          {details.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[6px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-semibold text-ink">{value}</Text>
            </View>
          ))}
        </Card>

        <Text className="mt-2 text-[12px] leading-[18px] text-muted">
          Referência LV-1082 · Até 2 dias úteis. Este valor já não está disponível para novo
          levantamento.
        </Text>

        <PrimaryButton
          label="Ver movimentos"
          className="mt-4"
          onPress={() => router.push(routeFor("P17"))}
        />
        <RowLink
          title="Histórico de serviços"
          subtitle="Serviços concluídos e cancelados"
          onPress={() => router.push(routeFor("P24"))}
        />
      </Page>
    </DesignScreen>
  );
}
