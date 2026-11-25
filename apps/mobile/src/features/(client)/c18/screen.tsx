import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
} from "../../../shared/components/design";
import { FeedbackPanel } from "../../../shared/components/FeedbackPanel";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientReservaConfirmada() {
  return (
    <DesignScreen>
      <AppBar title="Reserva confirmada" back onBack={() => router.push(routeFor("C25"))} />
      <Page>
        <FeedbackPanel variant="booking-confirmed" showActions={false} />

        <Banner className="mt-4">✓ Reserva confirmada · Pagamento recebido</Banner>

        <View className="mt-5">
          <Card>
            <Text className="text-[17px] font-bold text-ink">Tranças box braids</Text>
            <Text className="mt-2 text-[13px] text-muted">Ana Manuel · Estúdio Raiz</Text>
            <Text className="mt-2 text-[18px] font-bold text-primary">21 nov · 10:00–12:30</Text>
          </Card>
        </View>

        <Card>
          <View className="flex-row justify-between py-1">
            <Text className="text-[14px] text-muted">Pago por Multicaixa</Text>
            <Text className="text-[15px] font-bold text-ink">19.000 Kz</Text>
          </View>
          <View className="flex-row justify-between py-1">
            <Text className="text-[14px] text-muted">Referência</Text>
            <Text className="text-[15px] font-bold text-ink">NB-2048</Text>
          </View>
        </Card>

        <RowLink
          title="Onde te esperamos"
          subtitle="Estúdio Raiz · Talatona, Luanda"
          onPress={() => router.push(routeFor("C12"))}
        />

        <PrimaryButton
          label="Ver a minha reserva"
          className="mt-2"
          onPress={() => router.push(routeFor("C26"))}
        />
        <SecondaryButton
          label="Falar com Ana"
          className="mt-4"
          onPress={() => router.push(routeFor("C24"))}
        />
      </Page>
    </DesignScreen>
  );
}
