import { router } from "expo-router";
import { Text, View } from "react-native";
import {
  AppBar,
  Banner,
  Body,
  DesignScreen,
  Page,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const lines: [string, string][] = [
  ["Serviço", "18.000 Kz"],
  ["Comissão · 10%", "−1.800 Kz"],
  ["Líquido do espaço", "16.200 Kz"],
];

export default function BusinessReservaDoEspaco() {
  return (
    <DesignScreen>
      <AppBar title="Reserva do espaço" back onBack={() => router.push(routeFor("E07"))} />
      <Page>
        <Banner tone="lime">✓ Confirmada · NB-2048</Banner>

        <Title className="mt-4">Tranças box braids</Title>
        <Body className="mt-2 text-muted">Joana António · 21 nov · 10:00–12:30</Body>

        <View className="mt-5">
          <RowLink
            title="Profissional responsável"
            subtitle="Ana Manuel · Cabeleireira"
            onPress={() => router.push(routeFor("E04"))}
          />
        </View>
        <RowLink
          title="Atendimento"
          subtitle="Estúdio Raiz · Talatona"
          onPress={() => router.push(routeFor("E03"))}
        />

        <View className="mt-1 rounded-[16px] bg-surface p-4">
          {lines.map(([label, value]) => (
            <View key={label} className="flex-row items-center justify-between py-[7px]">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <Body className="mt-4 text-muted">
          A gestora acompanha a reserva. Apenas pessoas autorizadas acedem aos dados
          necessários.
        </Body>

        <SecondaryButton
          label="Voltar à agenda"
          className="mt-4"
          onPress={() => router.push(routeFor("E07"))}
        />
      </Page>
    </DesignScreen>
  );
}
