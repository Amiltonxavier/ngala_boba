import { Pressable, Text, View } from "react-native";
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
  { label: "Pago", value: "19.000 Kz" },
  { label: "Penalização", value: "0 Kz" },
  { label: "Reembolso", value: "19.000 Kz" },
];

export default function ClientCancelarReserva() {
  return (
    <DesignScreen>
      <AppBar title="Cancelar reserva" back onBack={() => router.push(routeFor("C26"))} />
      <Page>
        <Title>Precisas de cancelar?</Title>
        <Text className="mt-5 text-[15px] leading-[21px] text-muted">
          Tranças box braids · 21 nov · 10:00
        </Text>

        <Banner className="mt-5">
          Estás dentro do prazo de cancelamento gratuito. Receberás o valor total pago.
        </Banner>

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

        <DesignField className="mt-1" label="Motivo · opcional" value="Alteração de planos" />
        <Text className="mt-5 text-[13px] leading-[18px] text-muted">
          O reembolso será enviado para o método de pagamento original em até 5 dias úteis.
        </Text>

        <PrimaryButton
          className="mt-5"
          label="Manter a minha reserva"
          onPress={() => router.push(routeFor("C26"))}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(routeFor("C38"))}
          className="mt-5 h-[54px] items-center justify-center rounded-[14px] bg-danger px-5"
        >
          <Text className="text-[16px] font-semibold text-surface">Confirmar cancelamento</Text>
        </Pressable>
      </Page>
    </DesignScreen>
  );
}
