import { Text, View } from "react-native";
import { router } from "expo-router";
import {
  AppBar,
  Banner,
  Card,
  DesignField,
  DesignScreen,
  Eyebrow,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Title,
} from "../../../shared/components/design";
import { routeFor } from "../../../shared/constants/design/routes";

export default function ClientPagamento() {
  return (
    <DesignScreen>
      <AppBar title="Pagamento" back onBack={() => router.push(routeFor("C16"))} />
      <Page>
        <Eyebrow>RESERVA · PASSO 3 DE 3</Eyebrow>
        <Title className="mt-4">Pagamento seguro</Title>
        <Text className="mt-3 text-[15px] leading-[21px] text-muted">
          O horário só fica reservado após a confirmação do pagamento.
        </Text>

        <View className="mt-5">
          <RowLink title="◉ Multicaixa Express" subtitle="Recebe o pedido no teu telemóvel" />
        </View>

        <DesignField
          className="mt-3"
          label="Número associado ao Multicaixa Express"
          value="+244 923 456 789"
        />

        <Card className="mt-4">
          <View className="flex-row justify-between">
            <Text className="text-[14px] text-muted">Valor total</Text>
            <Text className="text-[15px] font-bold text-ink">19.000 Kz</Text>
          </View>
        </Card>

        <Banner>
          Confirma o pedido no Multicaixa Express. Nunca te pedimos o PIN nesta aplicação.
        </Banner>
        <PrimaryButton
          label="Pagar 19.000 Kz"
          className="mt-5"
          onPress={() => router.push(routeFor("C44"))}
        />
        <SecondaryButton
          label="Voltar ao resumo"
          className="mt-4"
          onPress={() => router.push(routeFor("C16"))}
        />
      </Page>
    </DesignScreen>
  );
}
