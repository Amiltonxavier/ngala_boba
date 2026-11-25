import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const money: [string, string][] = [
  ["Valor do serviço", "18.000 Kz"],
  ["Comissão · 10%", "−1.800 Kz"],
  ["A receber", "16.200 Kz"],
];

export default function ProfessionalDetalhesDaReserva() {
  return (
    <DesignScreen>
      <AppBar title="Detalhes da reserva" back onBack={() => router.push(routeFor("P14"))} />
      <Page>
        <Banner>✓ Confirmada · NB-2048</Banner>
        <Title className="mt-4">Joana António</Title>
        <Body className="mt-2 text-muted">Tranças box braids · 21 nov · 10:00–12:30</Body>

        <RowLink
          className="mt-4"
          title="Atendimento no salão"
          subtitle="Estúdio Raiz · Talatona"
          onPress={() => router.push(routeFor("P14"))}
        />

        <View className="rounded-[16px] bg-surface p-4">
          {money.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[6px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <Text className="mt-3 text-[12px] leading-[18px] text-muted">
          A taxa do cliente não é descontada dos teus rendimentos.
        </Text>

        <PrimaryButton
          label="Enviar mensagem à cliente"
          className="mt-4"
          onPress={() => router.push(routeFor("P16"))}
        />

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          A conclusão do serviço fica disponível após o início do atendimento.
        </Text>
      </Page>
    </DesignScreen>
  );
}
