import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Eyebrow,
  Page,
  PrimaryButton,
  RowLink,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

const lines = [
  ["Serviço", "18.000 Kz"],
  ["Taxa da plataforma", "1.000 Kz"],
  ["Deslocação", "0 Kz"],
  ["Total a pagar", "19.000 Kz"],
];

export default function ClientResumoReserva() {
  return (
    <DesignScreen>
      <AppBar title="Resumo da reserva" back onBack={() => router.push(routeFor("C15"))} />
      <Page>
        <Eyebrow>RESERVA · PASSO 2 DE 3</Eyebrow>
        <Title className="mt-4">Está tudo certo?</Title>

        <View className="mt-5">
          <Card onPress={() => router.push(routeFor("C15"))}>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">Ana Manuel · Estúdio Raiz</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">21 nov · 10:00–12:30</Text>
          </Card>
        </View>

        <RowLink
          title="Atendimento no salão"
          subtitle="Talatona, Luanda · Ver estabelecimento"
          onPress={() => router.push(routeFor("C12"))}
        />

        <Card className="mt-2">
          {lines.map(([label, value]) => (
            <View key={label} className="flex-row justify-between py-1">
              <Text className="text-[14px] text-muted">{label}</Text>
              <Text className="text-[15px] font-bold text-ink">{value}</Text>
            </View>
          ))}
        </Card>

        <Banner>
          Cancelamento gratuito até 20 nov, às 10:00. Reembolso integral dentro deste prazo.
        </Banner>
        <PrimaryButton
          label="Continuar para pagamento"
          className="mt-5"
          onPress={() => router.push(routeFor("C17"))}
        />
      </Page>
    </DesignScreen>
  );
}
