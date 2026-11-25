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

const payment: [string, string][] = [
  ["Serviço", "20.000 Kz"],
  ["Deslocação", "2.000 Kz"],
  ["Taxa", "1.000 Kz"],
];

export default function ClientReservaAoDomicilio() {
  return (
    <DesignScreen>
      <AppBar title="Reserva ao domicílio" back onBack={() => router.push(routeFor("C22"))} />
      <Page>
        <Banner>✓ Confirmada · NB-2051</Banner>
        <Title className="mt-4">Tranças ao domicílio</Title>
        <Body className="mt-2 text-muted">Ana Manuel · 23 nov · 09:00–11:30</Body>

        <View className="mt-4">
          <RowLink
            title="Morada do atendimento"
            subtitle="Rua das Acácias, 12 · Talatona"
            onPress={() => router.push(routeFor("C22"))}
          />
        </View>

        <View className="rounded-[16px] bg-surface p-4">
          <Text className="text-[13px] font-semibold text-primary">Pagamento recebido</Text>
          {payment.map(([label, value]) => (
            <View key={label} className="mt-2 flex-row items-center justify-between">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-semibold text-ink">{value}</Text>
            </View>
          ))}
        </View>

        <Text className="mt-4 text-[12px] leading-[18px] text-muted">
          Cancelamento gratuito até 22 nov às 09:00. A morada está visível apenas para Ana.
        </Text>

        <PrimaryButton
          label="Voltar aos meus pedidos"
          className="mt-4"
          onPress={() => router.push(routeFor("C22"))}
        />
      </Page>
    </DesignScreen>
  );
}
